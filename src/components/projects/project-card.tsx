import Link from "next/link";
import { Archive, Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { ProjectWithStats } from "@/types/domain";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { formatDistanceDate } from "@/lib/utils";

interface ProjectCardProps {
  project: ProjectWithStats;
  onEdit: (project: ProjectWithStats) => void;
  onDelete: (project: ProjectWithStats) => void;
  onArchive: (project: ProjectWithStats) => void;
  onDuplicate: (project: ProjectWithStats) => void;
}

export function ProjectCard({ project, onEdit, onDelete, onArchive, onDuplicate }: ProjectCardProps) {
  return (
    <Card className="animate-in flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: project.color }} />
            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">{project.title}</h3>
          </div>
          <p className="line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{project.description || "Sem descricao"}</p>
        </div>

        <div className="group relative">
          <Button size="icon" variant="ghost">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
          <div className="invisible absolute right-0 top-10 z-10 w-44 rounded-xl border border-slate-200 bg-white p-1 opacity-0 shadow-md transition group-hover:visible group-hover:opacity-100 dark:border-slate-700 dark:bg-slate-900">
            <button className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => onEdit(project)} type="button">
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </button>
            <button className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => onDuplicate(project)} type="button">
              <Copy className="mr-2 h-4 w-4" />
              Duplicar
            </button>
            <button className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => onArchive(project)} type="button">
              <Archive className="mr-2 h-4 w-4" />
              Arquivar
            </button>
            <button className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30" onClick={() => onDelete(project)} type="button">
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Progresso</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{project.progress}%</span>
        </div>
        <Progress value={project.progress} />
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <Badge>{project.totalNodes} blocos</Badge>
        {project.urgentCount ? <Badge className="border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{project.urgentCount} urgentes</Badge> : null}
        {project.reviewCount ? <Badge className="border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{project.reviewCount} revisao</Badge> : null}
      </div>

      <div className="mt-auto flex items-center justify-between pt-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">Atualizado {formatDistanceDate(project.updated_at)}</span>
        <Link href={`/projects/${project.id}`}>
          <Button>Abrir</Button>
        </Link>
      </div>
    </Card>
  );
}
