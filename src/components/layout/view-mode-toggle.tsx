"use client";

import { Monitor, Smartphone, WandSparkles } from "lucide-react";
import { usePreferencesStore } from "@/stores/preferences-store";
import { cn } from "@/lib/utils";

export function ViewModeToggle({ className }: { className?: string }) {
  const viewMode = usePreferencesStore((state) => state.viewMode);
  const setViewMode = usePreferencesStore((state) => state.setViewMode);

  return (
    <div className={cn("inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900", className)}>
      <button
        className={cn(
          "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
          viewMode === "auto" ? "bg-teal-100 text-teal-900 dark:bg-teal-900/30 dark:text-teal-100" : "text-slate-500",
        )}
        onClick={() => setViewMode("auto")}
        type="button"
      >
        <WandSparkles className="h-3.5 w-3.5" />
        Auto
      </button>
      <button
        className={cn(
          "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
          viewMode === "mobile"
            ? "bg-teal-100 text-teal-900 dark:bg-teal-900/30 dark:text-teal-100"
            : "text-slate-500",
        )}
        onClick={() => setViewMode("mobile")}
        type="button"
      >
        <Smartphone className="h-3.5 w-3.5" />
        Celular
      </button>
      <button
        className={cn(
          "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
          viewMode === "desktop"
            ? "bg-teal-100 text-teal-900 dark:bg-teal-900/30 dark:text-teal-100"
            : "text-slate-500",
        )}
        onClick={() => setViewMode("desktop")}
        type="button"
      >
        <Monitor className="h-3.5 w-3.5" />
        Notebook
      </button>
    </div>
  );
}
