"use client";

import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { SupabaseAuthProvider } from "@/components/providers/supabase-auth-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SupabaseAuthProvider>
        {children}
        <Toaster position="top-right" richColors />
      </SupabaseAuthProvider>
    </ThemeProvider>
  );
}
