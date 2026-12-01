import { createContext, useContext } from "react";
import type { UserProfile, AuthStatus } from "@/types";

export type { UserProfile, AuthStatus };

/** Who is signed in, and the two ways to change it. The cart count is not here: see `useCartCount`. */
export interface AuthContextValue {
  status: AuthStatus;
  user: UserProfile | null;
  login: (tokens: {
    accessToken: string;
    refreshToken: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
