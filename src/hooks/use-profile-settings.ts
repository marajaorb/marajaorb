"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile, getProfile, getSettings, updateSettings } from "@/lib/data/service";
import type { Profile, UserSettings } from "@/types/domain";
import { useCurrentUser } from "@/hooks/use-current-user";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useTheme } from "next-themes";

export function useProfileSettings() {
  const { user } = useCurrentUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const hydrateFromRemote = usePreferencesStore((state) => state.hydrateFromRemote);
  const { setTheme } = useTheme();

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const supabase = createClient();
    await ensureProfile(supabase, user);
    const [nextProfile, nextSettings] = await Promise.all([getProfile(supabase, user.id), getSettings(supabase, user.id)]);

    setProfile(nextProfile);
    setSettings(nextSettings);

    hydrateFromRemote({
      viewMode: nextSettings.view_mode,
      densityMode: nextSettings.density_mode,
      themeMode: nextSettings.theme_mode,
      accentColor: nextSettings.accent_color,
      confirmBeforeDelete: nextSettings.confirm_before_delete,
    });

    setTheme(nextSettings.theme_mode);
    setLoading(false);
  }, [user, hydrateFromRemote, setTheme]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = useCallback(
    async (values: Partial<UserSettings>) => {
      if (!user) return null;

      const supabase = createClient();
      const saved = await updateSettings(supabase, user.id, {
        view_mode: values.view_mode,
        theme_mode: values.theme_mode,
        density_mode: values.density_mode,
        accent_color: values.accent_color,
        confirm_before_delete: values.confirm_before_delete,
      });

      setSettings(saved);
      return saved;
    },
    [user],
  );

  return {
    profile,
    settings,
    loading,
    reload: load,
    saveSettings,
  };
}
