"use client";

import { useEffect, useState } from "react";
import { LogOut, Save } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import { usePreferencesStore } from "@/stores/preferences-store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export default function SettingsPage() {
  const { profile, loading, saveSettings } = useProfileSettings();
  const viewMode = usePreferencesStore((state) => state.viewMode);
  const densityMode = usePreferencesStore((state) => state.densityMode);
  const themeMode = usePreferencesStore((state) => state.themeMode);
  const accentColor = usePreferencesStore((state) => state.accentColor);
  const confirmBeforeDelete = usePreferencesStore((state) => state.confirmBeforeDelete);

  const setViewMode = usePreferencesStore((state) => state.setViewMode);
  const setDensityMode = usePreferencesStore((state) => state.setDensityMode);
  const setThemeMode = usePreferencesStore((state) => state.setThemeMode);
  const setAccentColor = usePreferencesStore((state) => state.setAccentColor);
  const setConfirmBeforeDelete = usePreferencesStore((state) => state.setConfirmBeforeDelete);

  const { setTheme } = useTheme();
  const [name, setName] = useState("");

  useEffect(() => {
    if (profile) {
      setName(profile.name ?? "");
    }
  }, [profile]);

  if (loading) {
    return <div className="text-sm text-slate-500">Carregando configuracoes...</div>;
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <h1 className="text-2xl font-bold">Configuracoes</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Personalize tema, visualizacao e comportamento do aplicativo.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-4">
          <h2 className="font-semibold">Conta</h2>
          <div>
            <label className="mb-1 block text-sm">Nome</label>
            <Input onChange={(event) => setName(event.target.value)} value={name} />
          </div>
          <div>
            <label className="mb-1 block text-sm">E-mail</label>
            <Input disabled value={profile?.email ?? ""} />
          </div>
          <Button
            onClick={async () => {
              try {
                if (!profile?.id) return;
                await createClient().from("profiles").update({ name }).eq("id", profile.id);
                toast.success("Nome atualizado.");
              } catch {
                toast.error("Falha ao atualizar nome.");
              }
            }}
          >
            <Save className="mr-2 h-4 w-4" />
            Salvar perfil
          </Button>
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="font-semibold">Aparencia e Layout</h2>

          <div>
            <label className="mb-1 block text-sm">Modo de visualizacao</label>
            <Select
              onChange={(event) => setViewMode(event.target.value as any)}
              options={[
                { label: "Automatico", value: "auto" },
                { label: "Celular", value: "mobile" },
                { label: "Notebook", value: "desktop" },
              ]}
              value={viewMode}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm">Tema</label>
            <Select
              onChange={(event) => {
                const value = event.target.value as "light" | "dark" | "system";
                setThemeMode(value);
                setTheme(value);
              }}
              options={[
                { label: "Claro", value: "light" },
                { label: "Escuro", value: "dark" },
                { label: "Sistema", value: "system" },
              ]}
              value={themeMode}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm">Densidade visual</label>
            <Select
              onChange={(event) => setDensityMode(event.target.value as any)}
              options={[
                { label: "Confortavel", value: "comfortable" },
                { label: "Compacta", value: "compact" },
              ]}
              value={densityMode}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm">Cor principal</label>
            <Input onChange={(event) => setAccentColor(event.target.value)} type="color" value={accentColor} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p className="text-sm font-medium">Confirmacao antes de excluir</p>
              <p className="text-xs text-slate-500">Evita exclusoes acidentais.</p>
            </div>
            <Switch checked={confirmBeforeDelete} onCheckedChange={setConfirmBeforeDelete} />
          </div>

          <Button
            onClick={async () => {
              if (!profile?.id) return;

              try {
                await saveSettings({
                  view_mode: viewMode,
                  theme_mode: themeMode,
                  density_mode: densityMode,
                  accent_color: accentColor,
                  confirm_before_delete: confirmBeforeDelete,
                } as any);

                toast.success("Configuracoes salvas.");
              } catch {
                toast.error("Falha ao salvar configuracoes.");
              }
            }}
          >
            <Save className="mr-2 h-4 w-4" />
            Salvar preferencias
          </Button>
        </Card>
      </div>

      <Card className="p-4">
        <Button
          onClick={async () => {
            await createClient().auth.signOut();
            window.location.href = "/login";
          }}
          variant="danger"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sair da conta
        </Button>
      </Card>
    </div>
  );
}
