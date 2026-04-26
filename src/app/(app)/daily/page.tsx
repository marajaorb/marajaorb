"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CopyPlus, Filter, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  copyDailyFromPrevious,
  createDailyColumn,
  createDailyTask,
  deleteDailyColumn,
  deleteDailyTask,
  fetchDailyBoardData,
  reorderDailyColumns,
  reorderDailyTasks,
  updateDailyColumn,
  updateDailyTask,
} from "@/lib/data/service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { toDateKey } from "@/lib/utils";
import type { DailyColumn, DailyTask } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { KanbanBoard } from "@/components/daily/kanban-board";

export default function DailyPage() {
  const { user } = useCurrentUser();
  const [date, setDate] = useState(toDateKey(new Date()));
  const [loading, setLoading] = useState(true);
  const [boardTitle, setBoardTitle] = useState("");
  const [columns, setColumns] = useState<DailyColumn[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "done" | "urgent">("all");

  const load = useCallback(async () => {
    if (!user) return;

    setLoading(true);

    try {
      const supabase = createClient();
      const data = await fetchDailyBoardData(supabase, user.id, date);
      setBoardTitle(data.board.title);
      setColumns(data.columns);
      setTasks(data.tasks);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao carregar rotina.");
    } finally {
      setLoading(false);
    }
  }, [date, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    const urgent = tasks.filter((task) => task.priority === "urgent").length;
    return {
      total,
      completed,
      pending: total - completed,
      urgent,
    };
  }, [tasks]);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-[480px]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white/85 p-4 dark:border-slate-800 dark:bg-slate-950/65">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Rotina do Dia</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{boardTitle || "Kanban diario para loja, ERP, estoque e financeiro."}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input onChange={(event) => setDate(event.target.value)} type="date" value={date} />
            <Button onClick={() => setDate(toDateKey(new Date()))} variant="secondary">
              <CalendarDays className="mr-2 h-4 w-4" />
              Hoje
            </Button>
            <Button
              onClick={async () => {
                if (!user) return;
                const supabase = createClient();
                const result = await copyDailyFromPrevious(supabase, user.id, date);
                if (!result.copied) {
                  toast.info("Nao existe rotina anterior para copiar.");
                  return;
                }
                toast.success("Rotina de ontem copiada.");
                await load();
              }}
              variant="secondary"
            >
              <CopyPlus className="mr-2 h-4 w-4" />
              Copiar rotina de ontem
            </Button>
            <Button onClick={() => void load()} variant="secondary">
              <RefreshCcw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_180px]">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
            <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-900">Total: {summary.total}</div>
            <div className="rounded-lg bg-emerald-100 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              Concluidas: {summary.completed}
            </div>
            <div className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Pendentes: {summary.pending}
            </div>
            <div className="rounded-lg bg-rose-100 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              Urgentes: {summary.urgent}
            </div>
          </div>

          <Select
            onChange={(event) => setFilter(event.target.value as "all" | "pending" | "done" | "urgent")}
            options={[
              { label: "Filtro: Todas", value: "all" },
              { label: "Pendentes", value: "pending" },
              { label: "Concluidas", value: "done" },
              { label: "Urgentes", value: "urgent" },
            ]}
            value={filter}
          />
        </div>
      </section>

      {columns.length ? (
        <KanbanBoard
          columns={columns}
          onCreateColumn={async (title) => {
            if (!user) return;
            const board = await fetchDailyBoardData(createClient(), user.id, date);
            await createDailyColumn(createClient(), user.id, board.board.id, title);
            await load();
          }}
          onCreateTask={async (columnId, title) => {
            if (!user) return;
            await createDailyTask(createClient(), user.id, columnId, { title });
            await load();
          }}
          onDeleteColumn={async (columnId) => {
            if (!user) return;
            const ok = window.confirm("Excluir coluna e tarefas desta coluna?");
            if (!ok) return;
            await deleteDailyColumn(createClient(), user.id, columnId);
            await load();
          }}
          onDeleteTask={async (taskId) => {
            if (!user) return;
            await deleteDailyTask(createClient(), user.id, taskId);
            await load();
          }}
          onReorderColumns={async (orderedIds) => {
            if (!user) return;
            await reorderDailyColumns(createClient(), user.id, orderedIds);
            await load();
          }}
          onReorderTasks={async (updates) => {
            if (!user) return;
            await reorderDailyTasks(createClient(), user.id, updates);
            await load();
          }}
          onUpdateColumn={async (columnId, values) => {
            if (!user) return;
            await updateDailyColumn(createClient(), user.id, columnId, values);
            await load();
          }}
          onUpdateTask={async (taskId, values) => {
            if (!user) return;
            await updateDailyTask(createClient(), user.id, taskId, values);
            await load();
          }}
          taskFilter={filter}
          tasks={tasks}
        />
      ) : (
        <EmptyState
          action={
            <Button
              onClick={async () => {
                if (!user) return;
                await load();
              }}
            >
              <Filter className="mr-2 h-4 w-4" />
              Criar rotina
            </Button>
          }
          description="Nenhuma tarefa para esta data. Adicione uma tarefa ou copie a rotina de ontem."
          title="Rotina vazia"
        />
      )}
    </div>
  );
}
