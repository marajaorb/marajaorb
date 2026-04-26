"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarPlus2, CircleAlert, ClipboardList, FolderPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fetchDashboardStats } from "@/lib/data/service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { ProgressChart } from "@/components/dashboard/progress-chart";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceDate } from "@/lib/utils";
import type { ProjectWithStats } from "@/types/domain";

export default function DashboardPage() {
  const { user, loading: authLoading } = useCurrentUser();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    pendingTasks: 0,
    completedTasks: 0,
    urgentItems: 0,
    reviewItems: 0,
  });

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      setLoading(true);
      const supabase = createClient();
      const data = await fetchDashboardStats(supabase, user.id);
      setProjects(data.projects);
      setStats(data.stats);
      setLoading(false);
    };

    void load();
  }, [user]);

  const chartData = useMemo(
    () =>
      projects.slice(0, 8).map((project) => ({
        project: project.title.length > 14 ? `${project.title.slice(0, 14)}...` : project.title,
        progress: project.progress,
      })),
    [projects],
  );

  if (authLoading || loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton className="h-28" key={item} />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Ola, {user?.user_metadata?.name ?? "vamos organizar seu dia"}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tenha controle das suas rotinas da loja, ERP, assistencia tecnica e melhorias de sistema.
        </p>
      </section>

      <StatsGrid stats={stats} />

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <ProgressChart data={chartData.length ? chartData : [{ project: "Sem dados", progress: 0 }]} />

        <Card className="p-4">
          <CardHeader className="mb-3 px-0">
            <div>
              <CardTitle>Atalhos Rapidos</CardTitle>
              <CardDescription>Acesse as tarefas mais usadas.</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-2">
            <Link href="/projects">
              <Button className="w-full justify-between" variant="secondary">
                <span className="inline-flex items-center">
                  <FolderPlus className="mr-2 h-4 w-4" />
                  Novo projeto
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <Link href="/daily">
              <Button className="w-full justify-between" variant="secondary">
                <span className="inline-flex items-center">
                  <CalendarPlus2 className="mr-2 h-4 w-4" />
                  Nova rotina do dia
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <Link href="/pendencias">
              <Button className="w-full justify-between" variant="secondary">
                <span className="inline-flex items-center">
                  <ClipboardList className="mr-2 h-4 w-4" />
                  Ver pendencias
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <Link href="/pendencias?priority=urgent">
              <Button className="w-full justify-between" variant="secondary">
                <span className="inline-flex items-center">
                  <CircleAlert className="mr-2 h-4 w-4" />
                  Ver urgentes
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      <Card className="p-4">
        <CardHeader className="mb-3 px-0">
          <div>
            <CardTitle>Projetos recentes</CardTitle>
            <CardDescription>Continue de onde parou.</CardDescription>
          </div>
          <Link href="/projects">
            <Button variant="ghost">Ver todos</Button>
          </Link>
        </CardHeader>

        <div className="space-y-2">
          {projects.slice(0, 5).map((project) => (
            <Link
              className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-teal-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900"
              href={`/projects/${project.id}`}
              key={project.id}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{project.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Atualizado {formatDistanceDate(project.updated_at)}</p>
                </div>
                <span className="text-sm font-semibold text-teal-700 dark:text-teal-300">{project.progress}%</span>
              </div>
              <Progress className="mt-2" value={project.progress} />
            </Link>
          ))}

          {!projects.length ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Crie seu primeiro mapa de processos para comecar.
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
