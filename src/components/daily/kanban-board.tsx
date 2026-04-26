"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Clock3, GripVertical, Plus, Trash2 } from "lucide-react";
import type { DailyColumn, DailyTask, TaskPriority, TaskStatus } from "@/types/domain";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { priorityClass, priorityLabel, statusClass, statusLabel } from "@/lib/utils";
import { useEffectiveViewMode } from "@/hooks/use-effective-view-mode";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface KanbanBoardProps {
  columns: DailyColumn[];
  tasks: DailyTask[];
  taskFilter: "all" | "pending" | "done" | "urgent";
  onCreateColumn: (title: string) => Promise<void>;
  onUpdateColumn: (columnId: string, values: Partial<DailyColumn>) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
  onCreateTask: (columnId: string, title: string) => Promise<void>;
  onUpdateTask: (taskId: string, values: Partial<DailyTask>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onReorderColumns: (orderedIds: string[]) => Promise<void>;
  onReorderTasks: (updates: { id: string; column_id: string; position: number }[]) => Promise<void>;
}

function SortableTaskCard({
  task,
  onUpdate,
  onDelete,
}: {
  task: DailyTask;
  onUpdate: (taskId: string, values: Partial<DailyTask>) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id, data: { type: "task", task } });

  return (
    <Card
      className="space-y-2 p-3"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <div className="flex items-start gap-2">
        <button
          className={`mt-0.5 h-4 w-4 rounded border ${task.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}
          onClick={() => onUpdate(task.id, { completed: !task.completed, status: task.completed ? "pending" : "done" })}
          type="button"
        >
          {task.completed ? "?" : ""}
        </button>
        <input
          className={`w-full bg-transparent text-sm font-medium outline-none ${task.completed ? "line-through opacity-70" : ""}`}
          defaultValue={task.title}
          onBlur={(event) => onUpdate(task.id, { title: event.target.value })}
        />
      </div>

      <Textarea
        className="min-h-16 text-xs"
        defaultValue={task.notes ?? ""}
        onBlur={(event) => onUpdate(task.id, { notes: event.target.value })}
        placeholder="Observacao"
      />

      <div className="grid gap-2 sm:grid-cols-2">
        <Select
          onChange={(event) => onUpdate(task.id, { status: event.target.value as TaskStatus })}
          options={STATUS_OPTIONS}
          value={task.status}
        />
        <Select
          onChange={(event) => onUpdate(task.id, { priority: event.target.value as TaskPriority })}
          options={PRIORITY_OPTIONS}
          value={task.priority}
        />
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Input
            className="h-8 w-[90px]"
            defaultValue={task.scheduled_time ?? ""}
            onBlur={(event) => onUpdate(task.id, { scheduled_time: event.target.value })}
            type="time"
          />
          <span className={`rounded-full px-2 py-1 ${statusClass(task.status)}`}>{statusLabel(task.status)}</span>
          <span className={priorityClass(task.priority)}>{priorityLabel(task.priority)}</span>
        </div>

        <div className="flex items-center gap-1">
          <button {...attributes} {...listeners} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" type="button">
            <GripVertical className="h-4 w-4" />
          </button>
          <button className="rounded-md p-1 text-rose-600 hover:bg-rose-50" onClick={() => onDelete(task.id)} type="button">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Card>
  );
}

function SortableColumnCard({
  column,
  children,
  onUpdateColumn,
  onDeleteColumn,
  onCreateTask,
}: {
  column: DailyColumn;
  children: React.ReactNode;
  onUpdateColumn: (columnId: string, values: Partial<DailyColumn>) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
  onCreateTask: (columnId: string, title: string) => Promise<void>;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: column.id, data: { type: "column", column } });
  const [newTaskTitle, setNewTaskTitle] = useState("");

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <Card className="w-[310px] space-y-3 p-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: column.color }} />
          <input
            className="flex-1 bg-transparent text-sm font-semibold outline-none"
            defaultValue={column.title}
            onBlur={(event) => onUpdateColumn(column.id, { title: event.target.value })}
          />
          <button {...attributes} {...listeners} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" type="button">
            <GripVertical className="h-4 w-4" />
          </button>
          <button className="rounded-md p-1 text-rose-600 hover:bg-rose-50" onClick={() => onDeleteColumn(column.id)} type="button">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <Input
            onChange={(event) => setNewTaskTitle(event.target.value)}
            onKeyDown={async (event) => {
              if (event.key === "Enter" && newTaskTitle.trim()) {
                await onCreateTask(column.id, newTaskTitle.trim());
                setNewTaskTitle("");
              }
            }}
            placeholder="Nova tarefa"
            value={newTaskTitle}
          />
          <Button
            onClick={async () => {
              if (!newTaskTitle.trim()) return;
              await onCreateTask(column.id, newTaskTitle.trim());
              setNewTaskTitle("");
            }}
            size="icon"
            variant="secondary"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {children}
      </Card>
    </div>
  );
}

export function KanbanBoard({
  columns,
  tasks,
  taskFilter,
  onCreateColumn,
  onUpdateColumn,
  onDeleteColumn,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onReorderColumns,
  onReorderTasks,
}: KanbanBoardProps) {
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const mode = useEffectiveViewMode();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const tasksByColumn = useMemo(() => {
    return columns.reduce<Record<string, DailyTask[]>>((acc, column) => {
      let list = tasks.filter((task) => task.column_id === column.id).sort((a, b) => a.position - b.position);

      if (taskFilter === "pending") {
        list = list.filter((task) => !task.completed);
      } else if (taskFilter === "done") {
        list = list.filter((task) => task.completed);
      } else if (taskFilter === "urgent") {
        list = list.filter((task) => task.priority === "urgent");
      }

      acc[column.id] = list;
      return acc;
    }, {});
  }, [columns, tasks, taskFilter]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);

    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeColumn = columns.find((column) => column.id === active.id);
    const overColumn = columns.find((column) => column.id === over.id);

    if (activeColumn && overColumn) {
      const oldIndex = columns.findIndex((column) => column.id === active.id);
      const newIndex = columns.findIndex((column) => column.id === over.id);
      const next = arrayMove(columns, oldIndex, newIndex);
      await onReorderColumns(next.map((column) => column.id));
      return;
    }

    const activeTask = tasks.find((task) => task.id === active.id);
    if (!activeTask) return;

    const overTask = tasks.find((task) => task.id === over.id);
    const destinationColumnId = overTask?.column_id ?? String(over.id);
    const destinationColumn = columns.find((column) => column.id === destinationColumnId);

    if (!destinationColumn) return;

    const sourceList = tasks.filter((task) => task.column_id === activeTask.column_id).sort((a, b) => a.position - b.position);
    const destinationList = tasks.filter((task) => task.column_id === destinationColumnId).sort((a, b) => a.position - b.position);

    const sourceIndex = sourceList.findIndex((task) => task.id === activeTask.id);
    const rawDestinationIndex = overTask
      ? destinationList.findIndex((task) => task.id === overTask.id)
      : destinationList.length;

    if (sourceIndex === -1) return;

    let destinationIndex = rawDestinationIndex;
    if (destinationIndex < 0) destinationIndex = destinationList.length;

    const movedTask = { ...activeTask, column_id: destinationColumnId };

    const nextSource = [...sourceList];
    nextSource.splice(sourceIndex, 1);

    const nextDestination =
      activeTask.column_id === destinationColumnId
        ? nextSource
        : [...destinationList];

    nextDestination.splice(destinationIndex, 0, movedTask);

    const updates: { id: string; column_id: string; position: number }[] = [];

    if (activeTask.column_id === destinationColumnId) {
      nextDestination.forEach((task, index) => {
        updates.push({ id: task.id, column_id: destinationColumnId, position: index });
      });
    } else {
      nextSource.forEach((task, index) => {
        updates.push({ id: task.id, column_id: activeTask.column_id, position: index });
      });
      nextDestination.forEach((task, index) => {
        updates.push({ id: task.id, column_id: destinationColumnId, position: index });
      });
    }

    await onReorderTasks(updates);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          onChange={(event) => setNewColumnTitle(event.target.value)}
          onKeyDown={async (event) => {
            if (event.key === "Enter" && newColumnTitle.trim()) {
              await onCreateColumn(newColumnTitle.trim());
              setNewColumnTitle("");
            }
          }}
          placeholder="Adicionar coluna"
          value={newColumnTitle}
        />
        <Button
          onClick={async () => {
            if (!newColumnTitle.trim()) return;
            await onCreateColumn(newColumnTitle.trim());
            setNewColumnTitle("");
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Coluna
        </Button>
      </div>

      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd} onDragStart={handleDragStart} sensors={sensors}>
        <SortableContext items={columns.map((column) => column.id)} strategy={horizontalListSortingStrategy}>
          <div className={mode === "mobile" ? "flex snap-x gap-3 overflow-x-auto pb-2" : "flex gap-3 overflow-x-auto pb-3"}>
            {columns.map((column) => (
              <SortableColumnCard
                column={column}
                key={column.id}
                onCreateTask={onCreateTask}
                onDeleteColumn={onDeleteColumn}
                onUpdateColumn={onUpdateColumn}
              >
                <SortableContext items={(tasksByColumn[column.id] ?? []).map((task) => task.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {(tasksByColumn[column.id] ?? []).map((task) => (
                      <SortableTaskCard key={task.id} onDelete={onDeleteTask} onUpdate={onUpdateTask} task={task} />
                    ))}
                  </div>
                </SortableContext>

                {!tasksByColumn[column.id]?.length ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Nenhuma tarefa nesta coluna.
                  </div>
                ) : null}
              </SortableColumnCard>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {activeId ? (
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <Clock3 className="mr-1.5 h-3.5 w-3.5" />
          Arrastando item...
        </div>
      ) : null}
    </div>
  );
}
