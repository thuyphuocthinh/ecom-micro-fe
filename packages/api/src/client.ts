import { ApiError, CLIENT_ERROR_CODES } from "./errors";
import { DEVICE_ID_HEADER, getOrCreateDeviceId } from "./device";
import { TURNSTILE_TOKEN_HEADER } from "./turnstile";
import { readEventStream } from "./event-stream";
import {
  session as sharedSession,
  type Session,
  type TokenPair,
} from "./session";
import type {
  ApiPath,
  ApiResult,
  ApiSuccess,
  CallArgs,
  HttpMethod,
  PageMeta,
  ResponseData,
  UnwrapApiData,
} from "./types";

export interface ApiClientConfig {
  /** Where the API lives. Relative by default, so the Vite proxy (development) or the front gateway (production) handles it. */
  baseUrl?: string;
  fetch?: typeof fetch;
  session?: Session;
}

interface UntypedOptions {
  params?: Record<string, string | number>;
  query?: Record<string, unknown>;
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  turnstileToken?: string;
  signal?: AbortSignal;
  /** The page handles the failure itself: do not report it to the error listeners. */
  silent?: boolean;
  /** What to ask for in the `Accept` header; JSON when absent. */
  accept?: string;
}

export interface StreamOptions {
  params?: Record<string, string | number>;
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
  /** Stops the stream. Cancelling is not a failure: `stream` just returns. */
  signal?: AbortSignal;
  /** Called with response headers once the stream opens (e.g. `x-playground-session`). */
  onResponseHeaders?: (headers: Headers) => void;
  /** Called for every message of the stream with its name (`status`, `ping`...) and its data read as JSON. */
  onMessage: (event: string, data: unknown) => void;
}

export interface PostStreamOptions extends StreamOptions {
  body?: unknown;
}

/** The same sentence is reported once in this many milliseconds (five calls failing together show one message). */
const REPORT_AGAIN_AFTER_MS = 3000;

/** Only an expired access token is worth renewing: a wrong password or a revoked token will not get better. */
const EXPIRED_TOKEN_CODE = "AUTH-002";

/** A token the backend refuses outright (revoked, or not valid): the login is over, there is nothing to renew. */
const DEAD_TOKEN_CODES = new Set(["AUTH-003", "AUTH-004"]);

function isTokenExpired(
  code: string | undefined,
  message: string | undefined,
): boolean {
  if (code === EXPIRED_TOKEN_CODE) return true;
  if (
    code === "AUTH-004" &&
    typeof message === "string" &&
    message.toLowerCase().includes("expired")
  ) {
    return true;
  }
  return false;
}

export function createApiClient(config: ApiClientConfig = {}) {
  const baseUrl = (config.baseUrl ?? "/api/v1").replace(/\/+$/, "");
  const session = config.session ?? sharedSession;
  const fetchFn =
    config.fetch ??
    ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args));

  // One renewal at a time: calls that expire together wait for the same one
  let renewing: Promise<boolean> | null = null;

  const errorListeners = new Set<(error: ApiError) => void>();
  const reportedAt = new Map<string, number>();
  // Errors that ended the login: the shell already tells the customer about that, so they are not reported again
  const endedSession = new WeakSet<ApiError>();

  /** Tells every listener about a failed call, once per sentence in a short time. A broken listener hurts nobody. */
  function report(error: ApiError): void {
    const now = Date.now();
    for (const [sentence, at] of reportedAt) {
      if (now - at >= REPORT_AGAIN_AFTER_MS) reportedAt.delete(sentence);
    }
    if (reportedAt.has(error.userMessage)) return;
    reportedAt.set(error.userMessage, now);
    for (const listener of [...errorListeners]) {
      try {
        listener(error);
      } catch {
        // The listener's own failure must not change what the call throws
      }
    }
  }

  function onError(listener: (error: ApiError) => void): () => void {
    errorListeners.add(listener);
    return () => errorListeners.delete(listener);
  }

  function buildUrl(path: string, options: UntypedOptions): string {
    let resolved = path;
    for (const [name, value] of Object.entries(options.params ?? {})) {
      resolved = resolved.replace(
        `{${name}}`,
        encodeURIComponent(String(value)),
      );
    }
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(options.query ?? {})) {
      if (value === undefined || value === null) continue;
      // The backend reads a list as one comma-separated value: status=PENDING,CONFIRMED
      search.set(name, Array.isArray(value) ? value.join(",") : String(value));
    }
    const queryString = search.toString();
    return `${baseUrl}${resolved}${queryString ? `?${queryString}` : ""}`;
  }

  async function send(
    method: string,
    url: string,
    options: UntypedOptions,
    accessToken: string | null,
  ): Promise<Response> {
    const deviceId = getOrCreateDeviceId();
    const headers: Record<string, string> = {
      ...(deviceId ? { [DEVICE_ID_HEADER]: deviceId } : {}),
      ...options.headers,
      Accept: options.accept ?? "application/json",
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (options.idempotencyKey)
      headers["Idempotency-Key"] = options.idempotencyKey;
    if (options.turnstileToken)
      headers[TURNSTILE_TOKEN_HEADER] = options.turnstileToken;
    const isFormData =
      typeof FormData !== "undefined" && options.body instanceof FormData;

    if (options.body !== undefined && !isFormData)
      headers["Content-Type"] = "application/json";

    try {
      return await fetchFn(url, {
        method: method.toUpperCase(),
        headers,
        body:
          options.body === undefined
            ? undefined
            : isFormData
              ? (options.body as BodyInit)
              : JSON.stringify(options.body),
        signal: options.signal,
      });
    } catch (cause) {
      // The page cancelled the call: that is not a failure of the network
      if (cause instanceof DOMException && cause.name === "AbortError")
        throw cause;
      throw new ApiError({
        status: 0,
        code: CLIENT_ERROR_CODES.NETWORK,
        message: "Could not reach the server",
      });
    }
  }

  async function readJson(response: Response): Promise<unknown> {
    if (response.status === 204) return null;
    try {
      const text = await response.text();
      if (!text || !text.trim()) return null;
      return JSON.parse(text);
    } catch {
      throw new ApiError({
        status: response.status,
        code: CLIENT_ERROR_CODES.BAD_RESPONSE,
        message: "The server answered with something that is not JSON",
      });
    }
  }

  function toApiError(response: Response, body: unknown): ApiError {
    const error = (body && typeof body === "object" ? body : {}) as Record<
      string,
      unknown
    >;
    const retryAfter = Number(response.headers.get("Retry-After"));
    return new ApiError({
      status: response.status,
      code:
        typeof error.code === "string" ? error.code : `HTTP_${response.status}`,
      message:
        typeof error.message === "string" ? error.message : response.statusText,
      errors: error.errors,
      traceId: typeof error.traceId === "string" ? error.traceId : undefined,
      retryAfterSeconds:
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    });
  }

  /** Trades the refresh token for a new pair. Goes around `request` on purpose: no old token, no renewing loops. */
  async function renewTokens(): Promise<boolean> {
    const refreshToken = session.getRefreshToken();
    if (!refreshToken) return false;
    try {
      const response = await fetchFn(`${baseUrl}/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) return false;
      const body = (await response.json()) as ApiSuccess<TokenPair>;
      if (!body?.data?.accessToken || !body.data.refreshToken) return false;
      session.set({
        accessToken: body.data.accessToken,
        refreshToken: body.data.refreshToken,
      });
      return true;
    } catch {
      return false;
    }
  }

  function renewOnce(): Promise<boolean> {
    if (!renewing) {
      renewing = renewTokens()
        .then((renewed) => {
          if (!renewed) {
            session.clear();
            session.notifyExpired();
          }
          return renewed;
        })
        .finally(() => {
          renewing = null;
        });
    }
    return renewing;
  }

  async function perform<T>(
    method: HttpMethod,
    path: string,
    options: UntypedOptions,
  ): Promise<ApiResult<T>> {
    const url = buildUrl(path, options);
    let sentToken = session.getAccessToken();
    let response = await send(method, url, options, sentToken);
    let body = await readJson(response);

    const errorBody = body as { code?: string; message?: string } | null;
    const isExpired =
      response.status === 401 &&
      isTokenExpired(errorBody?.code, errorBody?.message);

    if (isExpired) {
      const firstError = toApiError(response, body);
      if (!(await renewOnce())) {
        endedSession.add(firstError);
        throw firstError;
      }
      // Once only: if the new token is refused too, that is the answer
      sentToken = session.getAccessToken();
      response = await send(method, url, options, sentToken);
      body = await readJson(response);
    }

    if (!response.ok) {
      const error = toApiError(response, body);
      if (
        sentToken &&
        response.status === 401 &&
        DEAD_TOKEN_CODES.has(error.code) &&
        !isTokenExpired(error.code, error.message)
      ) {
        // Only the first call to learn it ends the login; calls that come later already see another token
        if (session.getAccessToken() === sentToken) {
          session.clear();
          session.notifyExpired();
        }
        endedSession.add(error);
      }
      throw error;
    }

    if (response.status === 204 || body === null) {
      return {
        data: null as T,
        replayed: false,
      };
    }

    const success = body as ApiSuccess<T>;
    return {
      data: success.data,
      meta: success.meta as PageMeta | undefined,
      replayed: response.headers.get("Idempotency-Replayed") === "true",
    };
  }

  async function request<T>(
    method: HttpMethod,
    path: string,
    options: UntypedOptions,
  ): Promise<ApiResult<T>> {
    try {
      return await perform<T>(method, path, options);
    } catch (error) {
      // A cancelled call is not an ApiError, so it is never reported
      if (
        error instanceof ApiError &&
        !options.silent &&
        !endedSession.has(error)
      ) {
        report(error);
      }
      throw error;
    }
  }

  async function errorOf(response: Response): Promise<ApiError> {
    return toApiError(response, await readJson(response).catch(() => null));
  }

  /**
   * Keeps a server-sent-events stream open and gives each message to `onMessage`. Resolves when the
   * server closes the stream or `signal` is aborted; throws an `ApiError` when it cannot open (the
   * server refuses, or the network is down) or breaks.
   *
   * It signs in like the other calls (an expired token is renewed once), but it never reports to
   * `api.onError`: a stream is an extra on top of normal calls, and the caller decides what a failure
   * means (try again, or ask now and then instead). A message whose data is not JSON is skipped.
   */
  async function openSseStream(
    method: "get" | "post",
    path: string,
    options: PostStreamOptions,
  ): Promise<void> {
    const url = buildUrl(path, options);
    const asked: UntypedOptions = {
      body: method === "post" ? options.body : undefined,
      headers: options.headers,
      signal: options.signal,
      accept: "text/event-stream",
    };

    try {
      let response = await send(method, url, asked, session.getAccessToken());
      let failure = response.ok ? null : await errorOf(response);
      if (
        failure &&
        response.status === 401 &&
        isTokenExpired(failure.code, failure.message)
      ) {
        if (!(await renewOnce())) throw failure;
        response = await send(method, url, asked, session.getAccessToken());
        failure = response.ok ? null : await errorOf(response);
      }
      if (failure) throw failure;
      if (!response.body) {
        throw new ApiError({
          status: response.status,
          code: CLIENT_ERROR_CODES.BAD_RESPONSE,
          message: "The server answered a stream with no body",
        });
      }

      options.onResponseHeaders?.(response.headers);

      for await (const message of readEventStream(response.body)) {
        let data: unknown;
        try {
          data = JSON.parse(message.data);
        } catch {
          continue;
        }
        try {
          options.onMessage(message.event, data);
        } catch {
          // The listener's own failure must not end the stream (as with the error listeners)
        }
      }
    } catch (error) {
      if (options.signal?.aborted) return; // cancelled on purpose
      if (error instanceof ApiError) throw error;
      // The connection broke in the middle of the stream
      throw new ApiError({
        status: 0,
        code: CLIENT_ERROR_CODES.NETWORK,
        message: "The connection to the server was lost",
      });
    }
  }

  /** Opens a GET SSE stream (used for live order status and stream reconnect). */
  function stream(path: string, options: StreamOptions): Promise<void> {
    return openSseStream("get", path, options);
  }

  /** Opens a POST SSE stream (used for AI chat streaming with request body). */
  function postStream(path: string, options: PostStreamOptions): Promise<void> {
    return openSseStream("post", path, options);
  }

  function call<M extends HttpMethod>(method: M) {
    return <P extends ApiPath<M>>(
      path: P,
      ...args: CallArgs<P, M>
    ): Promise<ApiResult<UnwrapApiData<ResponseData<P, M>>>> =>
      request(method, path, (args[0] ?? {}) as UntypedOptions);
  }

  return {
    get: call("get"),
    post: call("post"),
    put: call("put"),
    patch: call("patch"),
    delete: call("delete"),
    /** Opens a GET server-sent-events stream (see `stream` above). Not in the typed schema: the path is a plain string. */
    stream,
    /** Opens a POST server-sent-events stream with a JSON body. Not in the typed schema: the path is a plain string. */
    postStream,
    /** Renews the current access token using the shared single-flight refresh flow. */
    refreshSession: renewOnce,
    /** Every failed call of every app comes here (one listener, usually the shell's toast). Returns a function that stops listening. */
    onError,
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
