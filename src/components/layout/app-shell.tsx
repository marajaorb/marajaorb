"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useEffectiveViewMode } from "@/hooks/use-effective-view-mode";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { TopBar } from "@/components/layout/top-bar";

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
}

export function AppShell({ children, userName }: AppShellProps) {
  const effectiveMode = useEffectiveViewMode();
  const themeMode = usePreferencesStore((state) => state.themeMode);
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(themeMode);
  }, [themeMode, setTheme]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(20,184,166,0.13),_transparent_40%),linear-gradient(180deg,_#f8fafc_0%,_#f1f5f9_100%)] dark:bg-[radial-gradient(circle_at_top,_rgba(15,118,110,0.3),_transparent_30%),linear-gradient(180deg,_#020617_0%,_#0f172a_100%)]">
      <div className="flex min-h-screen">
        {effectiveMode === "desktop" ? <Sidebar userName={userName} /> : null}

        <div className="flex min-h-screen flex-1 flex-col">
          <TopBar />
          <main className="mx-auto w-full max-w-[1700px] flex-1 px-3 pb-24 pt-4 md:px-5 lg:px-7 lg:pb-8">{children}</main>
        </div>
      </div>

      {effectiveMode === "mobile" ? <MobileNav /> : null}
    </div>
  );
}
