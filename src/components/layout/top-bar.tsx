"use client";

import Link from "next/link";
import { Bell, Search, SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ViewModeToggle } from "@/components/layout/view-mode-toggle";
import { usePreferencesStore } from "@/stores/preferences-store";

export function TopBar() {
  const { setTheme, resolvedTheme } = useTheme();
  const density = usePreferencesStore((state) => state.densityMode);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
      <div className="mx-auto flex max-w-[1700px] items-center gap-2 lg:gap-4">
        <div className="relative hidden flex-1 max-w-xl md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Link href="/pendencias">
            <Input className="pl-9" placeholder="Buscar em projetos, blocos, checklist e rotina..." readOnly />
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <ViewModeToggle />
          <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 md:inline">
            Densidade: {density === "compact" ? "Compacta" : "Confortavel"}
          </span>
          <Button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            size="icon"
            variant="ghost"
          >
            <SunMoon className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost">
            <Bell className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
