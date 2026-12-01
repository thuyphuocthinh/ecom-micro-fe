import { describe, expect, it } from "vitest";
import { deriveAuthStatus, type AuthStatusInput } from "./useAuthStatus.ts";

const USER = {
  id: "u-1",
  displayName: "Nguyễn Văn A",
  email: "a@ecom.vn",
} as AuthStatusInput["user"];

const input = (over: Partial<AuthStatusInput>): AuthStatusInput => ({
  hasSession: true,
  loggingIn: false,
  userPending: false,
  user: null,
  ...over,
});

describe("deriveAuthStatus (AC-18, AC-19, AC-50, AC-55)", () => {
  it.each<[string, Partial<AuthStatusInput>, string]>([
    ["no login at all", { hasSession: false, user: USER }, "guest"],
    [
      "a login whose /users/me is on its way",
      { userPending: true },
      "checking",
    ],
    ["a login with its user", { user: USER }, "signedIn"],
    ["a login whose /users/me failed", { userPending: false }, "guest"],
    [
      "a login still merging the guest cart, even with its user",
      { loggingIn: true, user: USER },
      "checking",
    ],
    [
      "a login that ended while logging in",
      { hasSession: false, loggingIn: true },
      "guest",
    ],
  ])("%s → %s", (_, over, expected) => {
    expect(deriveAuthStatus(input(over))).toBe(expected);
  });
});
