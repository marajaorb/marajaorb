"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertOctagon, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fetchPendingPanel, globalSearch } from "@/lib/data/service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { priorityClass, priorityLabel, statusClass, statusLabel } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export default function PendingPage() {
  const { user } = useCurrentUser();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [completed, setCompleted] = useState<"all" | "yes" | "no">("all");
  const [results, setResults] = useState<any>({ projects: [], nodes: [], tasks: [], checks: [] });
  const [panelData, setPanelData] = useState<any>({ nodes: [], tasks: [] });

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      const supabase = createClient();

      const [pending, searchData] = await Promise.all([
        fetchPendingPanel(supabase, user.id),
        globalSearch(supabase, user.id, query || "*", {
          status: status as any,
          priority: priority as any,
          completed,
          projectId: "all",
        }),
      ]);

      setPanelData(pending);
      setResults(searchData);
      setLoading(false);
    };

    const timeout = setTimeout(() => void load(), 180);
    return () => clearTimeout(timeout);
  }, [user, query, status, priority, completed]);

  const overdueCount = useMemo(
    () => panelData.nodes.filter((node: any) => node.due_date && new Date(node.due_date) < new Date() && !node.completed).length,
    [panelData],
  );

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Pendencias e Busca Global</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Consulte tudo que esta pendente, em andamento, urgente, para revisar e vencido.
            </p>
          </div>
          <span className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-1 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertOctagon className="mr-2 h-4 w-4" />
            Vencidos: {overdueCount}
          </span>
        </div>

        <div className="mt-4 grid gap-2 lg:grid-cols-[1fr_160px_160px_160px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Buscar projetos, blocos, observacoes e tarefas" value={query} />
          </div>
          <Select onChange={(event) => setStatus(event.target.value)} options={[{ label: "Status: Todos", value: "all" }, ...STATUS_OPTIONS]} value={status} />
          <Select onChange={(event) => setPriority(event.target.value)} options={[{ label: "Prioridade: Todas", value: "all" }, ...PRIORITY_OPTIONS]} value={priority} />
          <Select
            onChange={(event) => setCompleted(event.target.value as "all" | "yes" | "no")}
            options={[
              { label: "Concluido: Todos", value: "all" },
              { label: "Somente concluidos", value: "yes" },
              { label: "Somente nao concluidos", value: "no" },
            ]}
            value={completed}
          />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-2 p-4">
          <h2 className="text-sm font-semibold">Painel de pendencias</h2>
          <div className="space-y-2">
            {panelData.nodes.slice(0, 12).map((node: any) => (
              <div className="rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700" key={node.id}>
                <p className="font-medium">{node.title}</p>
                <div className="mt-1 flex gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 ${statusClass(node.status)}`}>{statusLabel(node.status)}</span>
                  <span className={priorityClass(node.priority)}>{priorityLabel(node.priority)}</span>
                </div>
              </div>
            ))}
            {!panelData.nodes.length ? <p className="text-sm text-slate-500">Sem pendencias de blocos.</p> : null}
          </div>
        </Card>

        <Card className="space-y-2 p-4">
          <h2 className="text-sm font-semibold">Resultados da busca</h2>
          <div className="space-y-2">
            {results.projects.map((project: any) => (
              <div className="rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700" key={project.id}>
                <p className="font-medium">Projeto: {project.title}</p>
                <p className="text-xs text-slate-500">{project.description || "Sem descricao"}</p>
              </div>
            ))}
            {results.nodes.map((node: any) => (
              <div className="rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700" key={node.id}>
                <p className="font-medium">Bloco: {node.title}</p>
                <div className="mt-1 flex gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 ${statusClass(node.status)}`}>{statusLabel(node.status)}</span>
                  <span className={priorityClass(node.priority)}>{priorityLabel(node.priority)}</span>
                </div>
              </div>
            ))}
            {results.tasks.map((task: any) => (
              <div className="rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-700" key={task.id}>
                <p className="font-medium">Tarefa diaria: {task.title}</p>
                <div className="mt-1 flex gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 ${statusClass(task.status)}`}>{statusLabel(task.status)}</span>
                  <span className={priorityClass(task.priority)}>{priorityLabel(task.priority)}</span>
                </div>
              </div>
            ))}

            {!loading && !results.projects.length && !results.nodes.length && !results.tasks.length ? (
              <EmptyState description="Nenhum resultado para os filtros atuais." title="Busca vazia" />
            ) : null}
          </div>
        </Card>
      </section>
    </div>
  );
}
