import { AlertTriangle, CheckCircle2, Clock3, FolderKanban, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";

interface StatsGridProps {
  stats: {
    totalProjects: number;
    pendingTasks: number;
    completedTasks: number;
    urgentItems: number;
    reviewItems: number;
  };
}

export function StatsGrid({ stats }: StatsGridProps) {
  const cards = [
    {
      label: "Total de projetos",
      value: stats.totalProjects,
      icon: FolderKanban,
      tone: "text-sky-600",
      bg: "bg-sky-100 dark:bg-sky-950/40",
    },
    {
      label: "Tarefas pendentes",
      value: stats.pendingTasks,
      icon: Clock3,
      tone: "text-amber-600",
      bg: "bg-amber-100 dark:bg-amber-950/40",
    },
    {
      label: "Tarefas concluidas",
      value: stats.completedTasks,
      icon: CheckCircle2,
      tone: "text-emerald-600",
      bg: "bg-emerald-100 dark:bg-emerald-950/40",
    },
    {
      label: "Itens urgentes",
      value: stats.urgentItems,
      icon: AlertTriangle,
      tone: "text-rose-600",
      bg: "bg-rose-100 dark:bg-rose-950/40",
    },
    {
      label: "Para revisar",
      value: stats.reviewItems,
      icon: RefreshCw,
      tone: "text-violet-600",
      bg: "bg-violet-100 dark:bg-violet-950/40",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card className="animate-in p-4" key={card.label}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{card.value}</p>
              </div>
              <span className={`rounded-xl p-2 ${card.bg}`}>
                <Icon className={`h-5 w-5 ${card.tone}`} />
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
