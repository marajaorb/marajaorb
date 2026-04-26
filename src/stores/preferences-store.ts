"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DensityMode, ThemeMode, ViewMode } from "@/types/domain";

interface PreferencesState {
  viewMode: ViewMode;
  densityMode: DensityMode;
  themeMode: ThemeMode;
  accentColor: string;
  confirmBeforeDelete: boolean;
  setViewMode: (mode: ViewMode) => void;
  setDensityMode: (mode: DensityMode) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentColor: (color: string) => void;
  setConfirmBeforeDelete: (value: boolean) => void;
  hydrateFromRemote: (input: Partial<PreferencesState>) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      viewMode: "auto",
      densityMode: "comfortable",
      themeMode: "system",
      accentColor: "#0f766e",
      confirmBeforeDelete: true,
      setViewMode: (mode) => set({ viewMode: mode }),
      setDensityMode: (mode) => set({ densityMode: mode }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setAccentColor: (color) => set({ accentColor: color }),
      setConfirmBeforeDelete: (value) => set({ confirmBeforeDelete: value }),
      hydrateFromRemote: (input) =>
        set((state) => ({
          ...state,
          ...input,
        })),
    }),
    {
      name: "mdp-preferences",
      partialize: (state) => ({
        viewMode: state.viewMode,
        densityMode: state.densityMode,
        themeMode: state.themeMode,
        accentColor: state.accentColor,
        confirmBeforeDelete: state.confirmBeforeDelete,
      }),
    },
  ),
);
