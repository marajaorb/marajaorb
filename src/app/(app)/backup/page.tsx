"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Download, FileUp, FolderArchive } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { exportUserBackup, fetchProjectDetail, fetchProjectsWithStats, importUserBackup } from "@/lib/data/service";
import type { BackupPayload, ProjectWithStats } from "@/types/domain";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export default function BackupPage() {
  const { user } = useCurrentUser();
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("all");
  const [overwrite, setOverwrite] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const supabase = createClient();
      const list = await fetchProjectsWithStats(supabase, user.id, false);
      setProjects(list);
      if (list.length) {
        setSelectedProjectId(list[0].id);
      }
    };

    void load();
  }, [user]);

  const downloadJson = (content: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <h1 className="text-2xl font-bold">Backup e Exportacao</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Exporte e importe dados manualmente em JSON para manter uma copia de seguranca.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-4">
          <h2 className="text-base font-semibold">Exportar todos os dados</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Baixa perfil, configuracoes, projetos, blocos, checklist e rotina diaria.</p>
          <Button
            onClick={async () => {
              if (!user) return;
              const supabase = createClient();
              const payload = await exportUserBackup(supabase, user.id);
              downloadJson(payload, `backup-mapa-de-processos-${new Date().toISOString().slice(0, 10)}.json`);
              toast.success("Backup completo exportado.");
            }}
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar backup completo
          </Button>
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="text-base font-semibold">Exportar projeto especifico</h2>
          <Select
            onChange={(event) => setSelectedProjectId(event.target.value)}
            options={projects.map((project) => ({ label: project.title, value: project.id }))}
            value={selectedProjectId}
          />
          <Button
            onClick={async () => {
              if (!user || !selectedProjectId || selectedProjectId === "all") return;
              const data = await fetchProjectDetail(createClient(), user.id, selectedProjectId);
              downloadJson(data, `${data.project.title.replace(/\s+/g, "-").toLowerCase()}-projeto.json`);
              toast.success("Projeto exportado.");
            }}
            variant="secondary"
          >
            <FolderArchive className="mr-2 h-4 w-4" />
            Exportar projeto
          </Button>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="text-base font-semibold">Importar backup JSON</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Use apenas arquivos confiaveis. Antes de sobrescrever dados, confirme se deseja realmente substituir o que existe.
        </p>

        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4" />
          Importar pode alterar dados existentes.
        </div>

        <div className="flex items-center gap-3">
          <Switch checked={overwrite} onCheckedChange={setOverwrite} />
          <span className="text-sm">Sobrescrever dados atuais</span>
        </div>

        <label className="inline-flex w-fit cursor-pointer items-center rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800">
          <FileUp className="mr-2 h-4 w-4" />
          Selecionar arquivo JSON
          <input
            accept="application/json"
            className="hidden"
            onChange={async (event) => {
              if (!user) return;
              const file = event.target.files?.[0];
              if (!file) return;

              try {
                const text = await file.text();
                const payload = JSON.parse(text) as BackupPayload;

                if (overwrite) {
                  const ok = window.confirm("Confirmar sobrescrita completa dos dados atuais?");
                  if (!ok) return;
                }

                await importUserBackup(createClient(), user.id, payload, { overwrite });
                toast.success("Backup importado com sucesso.");
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Arquivo invalido.");
              }
            }}
            type="file"
          />
        </label>
      </Card>
    </div>
  );
}
