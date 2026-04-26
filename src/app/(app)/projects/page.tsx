"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { createProject, deleteProject, duplicateProject, fetchProjectsWithStats, updateProject } from "@/lib/data/service";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { ProjectInput } from "@/lib/validations/project";
import type { ProjectWithStats } from "@/types/domain";
import { usePreferencesStore } from "@/stores/preferences-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";

export default function ProjectsPage() {
  const { user } = useCurrentUser();
  const confirmBeforeDelete = usePreferencesStore((state) => state.confirmBeforeDelete);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithStats | null>(null);

  const loadProjects = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const data = await fetchProjectsWithStats(supabase, user.id, false);
      setProjects(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao carregar projetos.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.title.toLowerCase().includes(search.toLowerCase()) ||
        (project.description ?? "").toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      if (filter === "all") return true;
      if (filter === "pending") return project.pendingCount > 0;
      if (filter === "urgent") return project.urgentCount > 0;
      if (filter === "review") return project.reviewCount > 0;
      if (filter === "completed") return project.progress === 100;
      return true;
    });
  }, [projects, search, filter]);

  const handleCreateOrUpdate = async (values: ProjectInput) => {
    if (!user) return;

    setSaving(true);

    try {
      const supabase = createClient();

      if (editingProject) {
        await updateProject(supabase, editingProject.id, user.id, values);
        toast.success("Projeto atualizado.");
      } else {
        await createProject(supabase, user.id, values);
        toast.success("Projeto criado.");
      }

      await loadProjects();
      setEditingProject(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao salvar projeto.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project: ProjectWithStats) => {
    if (!user) return;

    if (confirmBeforeDelete) {
      const ok = window.confirm(`Deseja excluir o projeto \"${project.title}\"? Esta acao nao pode ser desfeita.`);
      if (!ok) return;
    }

    try {
      const supabase = createClient();
      await deleteProject(supabase, project.id, user.id);
      toast.success("Projeto excluido.");
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao excluir projeto.");
    }
  };

  const handleArchive = async (project: ProjectWithStats) => {
    if (!user) return;

    try {
      const supabase = createClient();
      await updateProject(supabase, project.id, user.id, { archived: true });
      toast.success("Projeto arquivado.");
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao arquivar projeto.");
    }
  };

  const handleDuplicate = async (project: ProjectWithStats) => {
    if (!user) return;

    try {
      const supabase = createClient();
      await duplicateProject(supabase, project.id, user.id);
      toast.success("Projeto duplicado.");
      await loadProjects();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao duplicar projeto.");
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Projetos</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Crie, edite, arquive e acompanhe o progresso dos seus mapas de processos.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingProject(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo projeto
          </Button>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_180px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar projeto" value={search} />
          </div>
          <Select
            onChange={(event) => setFilter(event.target.value)}
            options={[
              { label: "Todos", value: "all" },
              { label: "Pendentes", value: "pending" },
              { label: "Urgentes", value: "urgent" },
              { label: "Revisar", value: "review" },
              { label: "Concluidos", value: "completed" },
            ]}
            value={filter}
          />
        </div>
      </section>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <Skeleton className="h-60" key={item} />
          ))}
        </div>
      ) : filteredProjects.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              onArchive={handleArchive}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onEdit={(current) => {
                setEditingProject(current);
                setDialogOpen(true);
              }}
              project={project}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          action={
            <Button
              onClick={() => {
                setEditingProject(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Criar projeto
            </Button>
          }
          description="Crie seu primeiro mapa de processos para comecar."
          title="Nenhum projeto encontrado"
        />
      )}

      <ProjectFormDialog
        initialValues={editingProject}
        loading={saving}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingProject(null);
        }}
        onSubmit={handleCreateOrUpdate}
        open={dialogOpen}
      />
    </div>
  );
}
