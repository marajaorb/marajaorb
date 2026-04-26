"use client";

import { useAuth } from "@/components/providers/supabase-auth-provider";

export function useCurrentUser() {
  const { user, loading } = useAuth();

  return {
    user,
    loading,
    userId: user?.id ?? null,
  };
}
