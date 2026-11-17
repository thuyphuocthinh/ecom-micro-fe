export interface FacebookAuthResponse {
  status: "connected" | "not_authorized" | "unknown";
  authResponse?: {
    accessToken: string;
    expiresIn: number;
    signedRequest: string;
    userID: string;
    grantedScopes?: string;
  } | null;
}

export interface FacebookInitParams {
  appId: string;
  cookie?: boolean;
  xfbml?: boolean;
  version: string;
}

export interface FacebookLoginOptions {
  scope?: string;
  return_scopes?: boolean;
  auth_type?: string;
}

declare global {
  interface Window {
    fbAsyncInit?: () => void;
    FB?: {
      init: (params: FacebookInitParams) => void;
      login: (
        callback: (response: FacebookAuthResponse) => void,
        options?: FacebookLoginOptions,
      ) => void;
      getLoginStatus: (
        callback: (response: FacebookAuthResponse) => void,
      ) => void;
    };
  }
}

export function getFacebookAppId(): string {
  return (import.meta.env.VITE_FACEBOOK_APP_ID as string) || "";
}

let scriptPromise: Promise<void> | null = null;

export function loadFacebookScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("window is not available"));
  }

  if (window.FB) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const appId = getFacebookAppId();

    window.fbAsyncInit = function () {
      if (window.FB && appId) {
        window.FB.init({
          appId,
          cookie: true,
          xfbml: true,
          version: "v21.0",
        });
      }
      resolve();
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src*="connect.facebook.net"]',
    );

    if (existingScript) {
      if (window.FB) {
        resolve();
      } else {
        existingScript.addEventListener("load", () => resolve(), {
          once: true,
        });
        existingScript.addEventListener(
          "error",
          () => {
            scriptPromise = null;
            reject(new Error("Failed to load Facebook script"));
          },
          { once: true },
        );
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "facebook-jssdk";
    script.src = "https://connect.facebook.net/vi_VN/sdk.js";
    script.async = true;
    script.defer = true;
    script.crossOrigin = "anonymous";

    script.onload = () => {
      if (window.FB && appId) {
        window.FB.init({
          appId,
          cookie: true,
          xfbml: true,
          version: "v21.0",
        });
      }
      resolve();
    };

    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load Facebook script"));
    };

    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function resetFacebookScriptPromiseForTests(): void {
  scriptPromise = null;
}
