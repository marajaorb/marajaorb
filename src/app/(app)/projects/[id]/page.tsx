"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Download,
  Expand,
  Filter,
  Focus,
  Layers,
  Plus,
  Search,
  Shrink,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  createCheckItem,
  createNode,
  deleteCheckItem,
  deleteNode,
  fetchProjectDetail,
  reorderCheckItems,
  reorderNodes,
  updateCheckItem,
  updateNode,
} from "@/lib/data/service";
import type { NodeCheckItem, NodeItem, NodeViewMode } from "@/types/domain";
import { buildTree } from "@/lib/utils";
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from "@/lib/constants";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useEffectiveViewMode } from "@/hooks/use-effective-view-mode";
import { usePreferencesStore } from "@/stores/preferences-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/shared/empty-state";
import { NodeTreeView } from "@/components/nodes/node-tree-view";
import { NodeOrgView } from "@/components/nodes/node-org-view";
import { NodeListView } from "@/components/nodes/node-list-view";
import { NodeQuickCreateDialog } from "@/components/nodes/node-quick-create-dialog";
import { NodeDetailsPanel } from "@/components/nodes/node-details-panel";
import { Drawer } from "@/components/ui/drawer";

function filterTree(nodes: any[], search: string, statusFilter: string, priorityFilter: string): any[] {
  return nodes
    .map((node) => {
      const children = filterTree(node.children ?? [], search, statusFilter, priorityFilter);

      const matchesSearch = !search || `${node.title} ${node.description ?? ""} ${node.notes ?? ""}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || node.status === statusFilter;
      const matchesPriority = priorityFilter === "all" || node.priority === priorityFilter;
      const isMatch = matchesSearch && matchesStatus && matchesPriority;

      if (isMatch || children.length) {
        return {
          ...node,
          children,
        };
      }

      return null;
    })
    .filter(Boolean);
}

function collectDescendants(nodes: NodeItem[], targetId: string) {
  const map = new Map<string, NodeItem[]>();
  nodes.forEach((node) => {
    const list = map.get(node.parent_id ?? "root") ?? [];
    list.push(node);
    map.set(node.parent_id ?? "root", list);
  });

  const result: NodeItem[] = [];
  const walk = (id: string) => {
    const children = map.get(id) ?? [];
    children.forEach((child) => {
      result.push(child);
      walk(child.id);
    });
  };

  walk(targetId);
  return result;
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useCurrentUser();
  const effectiveMode = useEffectiveViewMode();
  const confirmBeforeDelete = usePreferencesStore((state) => state.confirmBeforeDelete);
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [checkItems, setCheckItems] = useState<NodeCheckItem[]>([]);
  const [view, setView] = useState<NodeViewMode>("tree");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createParentId, setCreateParentId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadProject = useCallback(async () => {
    if (!user || !params.id) return;

    setLoading(true);

    try {
      const supabase = createClient();
      const data = await fetchProjectDetail(supabase, user.id, params.id);
      setProject(data.project);
      setNodes(data.nodes);
      setCheckItems(data.checkItems);

      setSelectedNodeId((current) => current ?? data.nodes[0]?.id ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao carregar projeto.");
    } finally {
      setLoading(false);
    }
  }, [params.id, user]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const tree = useMemo(() => buildTree(nodes, checkItems), [nodes, checkItems]);
  const filteredTree = useMemo(() => filterTree(tree, search, statusFilter, priorityFilter), [tree, search, statusFilter, priorityFilter]);

  const totalNodes = nodes.length;
  const completedNodes = nodes.filter((node) => node.completed).length;
  const progress = totalNodes ? Math.round((completedNodes / totalNodes) * 100) : 0;

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedCheckItems = checkItems.filter((item) => item.node_id === selectedNodeId);

  const openDetails = (node: any) => {
    setSelectedNodeId(node.id);
    if (effectiveMode === "mobile") {
      setDrawerOpen(true);
    }
  };

  const handleCreateNode = async (title: string) => {
    if (!user || !project) return;

    try {
      const supabase = createClient();
      await createNode(supabase, user.id, project.id, {
        parent_id: createParentId,
        title,
      });

      toast.success("Bloco criado.");
      await loadProject();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao criar bloco.");
    }
  };

  const updateNodeLocal = (updatedNode: NodeItem) => {
    setNodes((current) => current.map((node) => (node.id === updatedNode.id ? updatedNode : node)));
  };

  const handleToggleCollapse = async (node: any) => {
    if (!user) return;

    const supabase = createClient();
    const updated = await updateNode(supabase, user.id, node.id, { collapsed: !node.collapsed });
    updateNodeLocal(updated);
  };

  const handleToggleCompleted = async (node: any) => {
    if (!user) return;

    const supabase = createClient();
    const updated = await updateNode(supabase, user.id, node.id, {
      completed: !node.completed,
      status: node.completed ? "pending" : "done",
    });

    updateNodeLocal(updated);

    const descendants = collectDescendants(nodes, node.id);
    if (!node.completed && descendants.length && descendants.every((child) => child.completed)) {
      toast.success("Todos os subitens estao concluidos. Voce pode finalizar o bloco pai.");
    }
  };

  const handleDeleteNode = async (node: any) => {
    if (!user) return;

    if (confirmBeforeDelete) {
      const ok = window.confirm(`Excluir bloco \"${node.title}\" e seus subniveis?`);
      if (!ok) return;
    }

    const supabase = createClient();
    await deleteNode(supabase, user.id, node.id);
    toast.success("Bloco removido.");
    await loadProject();
  };

  const handleDuplicateNode = async (node: any) => {
    if (!user || !project) return;

    try {
      const supabase = createClient();
      const created = await createNode(supabase, user.id, project.id, {
        parent_id: node.parent_id,
        title: `${node.title} (Copia)`,
        description: node.description,
        notes: node.notes,
        status: node.status,
        priority: node.priority,
        due_date: node.due_date,
        completed: false,
      });

      const nodeChecks = checkItems.filter((item) => item.node_id === node.id);
      await Promise.all(nodeChecks.map((item) => createCheckItem(supabase, user.id, created.id, item.title)));

      toast.success("Bloco duplicado.");
      await loadProject();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao duplicar bloco.");
    }
  };

  const handleReorderRootNodes = async (orderedIds: string[]) => {
    if (!user) return;
    const supabase = createClient();
    await reorderNodes(supabase, user.id, orderedIds);
    await loadProject();
  };

  const setAllCollapsed = async (collapsed: boolean) => {
    if (!user) return;

    const supabase = createClient();
    await Promise.all(nodes.map((node) => updateNode(supabase, user.id, node.id, { collapsed })));
    await loadProject();
  };

  const exportProject = () => {
    const payload = {
      project,
      nodes,
      checkItems,
      exported_at: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${project?.title?.replace(/\s+/g, "-").toLowerCase() ?? "projeto"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const detailsContent = (
    <NodeDetailsPanel
      checkItems={selectedCheckItems}
      node={selectedNode}
      onCreateCheckItem={async (nodeId, title) => {
        if (!user) return;
        const supabase = createClient();
        await createCheckItem(supabase, user.id, nodeId, title);
        await loadProject();
      }}
      onDeleteCheckItem={async (checkItemId) => {
        if (!user) return;
        const supabase = createClient();
        await deleteCheckItem(supabase, user.id, checkItemId);
        await loadProject();
      }}
      onDeleteNode={async (nodeId) => {
        const node = nodes.find((item) => item.id === nodeId);
        if (node) await handleDeleteNode(node);
      }}
      onEditCheckItem={async (checkItemId, title) => {
        if (!user) return;
        const supabase = createClient();
        await updateCheckItem(supabase, user.id, checkItemId, { title });
      }}
      onReorderCheckItems={async (orderedIds) => {
        if (!user) return;
        const supabase = createClient();
        await reorderCheckItems(supabase, user.id, orderedIds);
      }}
      onSaveNode={async (nodeId, values) => {
        if (!user) return;
        const supabase = createClient();
        await updateNode(supabase, user.id, nodeId, {
          ...values,
          due_date: values.due_date || null,
        });
        toast.success("Bloco atualizado.");
        await loadProject();
      }}
      onToggleCheckItem={async (checkItemId, completed) => {
        if (!user) return;
        const supabase = createClient();
        await updateCheckItem(supabase, user.id, checkItemId, { completed });
        await loadProject();
      }}
    />
  );

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{project?.title}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{project?.description || "Sem descricao"}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setCreateParentId(null);
                setCreateDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar bloco principal
            </Button>
            <Button onClick={() => void setAllCollapsed(false)} variant="secondary">
              <Expand className="mr-2 h-4 w-4" />
              Expandir tudo
            </Button>
            <Button onClick={() => void setAllCollapsed(true)} variant="secondary">
              <Shrink className="mr-2 h-4 w-4" />
              Recolher tudo
            </Button>
            <Button onClick={() => setFocusMode((prev) => !prev)} variant="secondary">
              <Focus className="mr-2 h-4 w-4" />
              Modo foco
            </Button>
            <Button onClick={exportProject} variant="secondary">
              <Download className="mr-2 h-4 w-4" />
              Exportar projeto
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_160px_160px] lg:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar dentro do projeto" value={search} />
          </div>
          <Select
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[{ label: "Status: Todos", value: "all" }, ...STATUS_OPTIONS.map((item) => ({ label: item.label, value: item.value }))]}
            value={statusFilter}
          />
          <Select
            onChange={(event) => setPriorityFilter(event.target.value)}
            options={[
              { label: "Prioridade: Todas", value: "all" },
              ...PRIORITY_OPTIONS.map((item) => ({ label: item.label, value: item.value })),
            ]}
            value={priorityFilter}
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="max-w-sm flex-1">
            <p className="mb-1 text-xs text-slate-500">Progresso total</p>
            <Progress value={progress} />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{completedNodes} de {totalNodes} concluidos - {progress}%</p>
        </div>
      </section>

      <section className={focusMode ? "grid gap-4" : "grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              onValueChange={(value) => setView(value as NodeViewMode)}
              options={[
                { value: "tree", label: "Modo Arvore" },
                { value: "org", label: "Modo Organograma" },
                { value: "list", label: "Modo Checklist" },
              ]}
              value={view}
            />

            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              {effectiveMode === "mobile" ? "Visualizacao Celular" : "Visualizacao Notebook"}
            </span>
          </div>

          {!filteredTree.length ? (
            <EmptyState
              action={
                <Button
                  onClick={() => {
                    setCreateParentId(null);
                    setCreateDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar bloco
                </Button>
              }
              description="Adicione o primeiro bloco deste projeto."
              title="Nenhum bloco encontrado"
            />
          ) : null}

          {filteredTree.length ? (
            view === "tree" ? (
              <NodeTreeView
                nodes={filteredTree}
                onAddChild={(node) => {
                  setCreateParentId(node.id);
                  setCreateDialogOpen(true);
                }}
                onDelete={(node) => void handleDeleteNode(node)}
                onDuplicate={(node) => void handleDuplicateNode(node)}
                onOpenDetails={openDetails}
                onReorderRootNodes={handleReorderRootNodes}
                onToggleCollapse={(node) => void handleToggleCollapse(node)}
                onToggleCompleted={(node) => void handleToggleCompleted(node)}
                selectedNodeId={selectedNodeId}
              />
            ) : view === "org" ? (
              <NodeOrgView
                nodes={filteredTree}
                onAddChild={(node) => {
                  setCreateParentId(node.id);
                  setCreateDialogOpen(true);
                }}
                onDelete={(node) => void handleDeleteNode(node)}
                onDuplicate={(node) => void handleDuplicateNode(node)}
                onOpenDetails={openDetails}
                onToggleCollapse={(node) => void handleToggleCollapse(node)}
                onToggleCompleted={(node) => void handleToggleCompleted(node)}
                selectedNodeId={selectedNodeId}
              />
            ) : (
              <NodeListView
                nodes={filteredTree}
                onAddChild={(node) => {
                  setCreateParentId(node.id);
                  setCreateDialogOpen(true);
                }}
                onDelete={(node) => void handleDeleteNode(node)}
                onDuplicate={(node) => void handleDuplicateNode(node)}
                onOpenDetails={openDetails}
                onToggleCollapse={(node) => void handleToggleCollapse(node)}
                onToggleCompleted={(node) => void handleToggleCompleted(node)}
                selectedNodeId={selectedNodeId}
              />
            )
          ) : null}
        </div>

        {!focusMode && effectiveMode === "desktop" ? (
          <aside className="sticky top-24 h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-semibold">Detalhes do bloco</h2>
            </div>
            {detailsContent}
          </aside>
        ) : null}
      </section>

      {effectiveMode === "mobile" ? (
        <Drawer onOpenChange={setDrawerOpen} open={drawerOpen} title="Detalhes do bloco">
          {detailsContent}
        </Drawer>
      ) : null}

      <NodeQuickCreateDialog
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateNode}
        open={createDialogOpen}
        title={createParentId ? "Novo subnivel" : "Novo bloco principal"}
      />
    </div>
  );
}
