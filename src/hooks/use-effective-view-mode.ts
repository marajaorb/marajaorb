"use client";

import { useEffect, useMemo, useState } from "react";
import { usePreferencesStore } from "@/stores/preferences-store";

function useViewportWidth() {
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    const updateWidth = () => setWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  return width;
}

export function useEffectiveViewMode() {
  const width = useViewportWidth();
  const mode = usePreferencesStore((state) => state.viewMode);

  return useMemo(() => {
    if (mode === "mobile") return "mobile" as const;
    if (mode === "desktop") return "desktop" as const;
    if (!width) return "desktop" as const;
    return width < 1024 ? ("mobile" as const) : ("desktop" as const);
  }, [width, mode]);
}
