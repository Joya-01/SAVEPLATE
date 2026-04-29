"use client";

import type { User } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

export type CurrentUserState = {
  user: User | null;
  loading: boolean;
};

export const useCurrentUser = (): CurrentUserState => {
  const { user, loading } = useAuth();
  return { user, loading };
};

