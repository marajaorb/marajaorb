"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useForm, useWatch } from "react-hook-form";
import { GripVertical, Plus } from "lucide-react";
import type { NodeCheckItem, NodeItem } from "@/types/domain";
import { nodeSchema, type NodeInput } from "@/lib/validations/node";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

interface NodeDetailsPanelProps {
  node: NodeItem | null;
  checkItems: NodeCheckItem[];
  onSaveNode: (nodeId: string, values: NodeInput) => Promise<void>;
  onDeleteNode: (nodeId: string) => Promise<void>;
  onCreateCheckItem: (nodeId: string, title: string) => Promise<void>;
  onToggleCheckItem: (checkItemId: string, completed: boolean) => Promise<void>;
  onEditCheckItem: (checkItemId: string, title: string) => Promise<void>;
  onDeleteCheckItem: (checkItemId: string) => Promise<void>;
  onReorderCheckItems: (orderedIds: string[]) => Promise<void>;
}

function SortableCheckItem({
  item,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: NodeCheckItem;
  onToggle: (id: string, checked: boolean) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });

  return (
    <div
      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button className="h-4 w-4 rounded border" onClick={() => onToggle(item.id, !item.completed)} type="button">
        {item.completed ? "?" : ""}
      </button>

      <input
        className="flex-1 bg-transparent text-sm outline-none"
        defaultValue={item.title}
        onBlur={(event) => onEdit(item.id, event.target.value)}
      />

      <button {...attributes} {...listeners} className="rounded-md p-1 text-slate-400" type="button">
        <GripVertical className="h-4 w-4" />
      </button>

      <button className="rounded-md px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30" onClick={() => onDelete(item.id)} type="button">
        Excluir
      </button>
    </div>
  );
}

export function NodeDetailsPanel({
  node,
  checkItems,
  onSaveNode,
  onDeleteNode,
  onCreateCheckItem,
  onToggleCheckItem,
  onEditCheckItem,
  onDeleteCheckItem,
  onReorderCheckItems,
}: NodeDetailsPanelProps) {
  const [newCheck, setNewCheck] = useState("");
  const [localItems, setLocalItems] = useState<NodeCheckItem[]>([]);

  const form = useForm<NodeInput>({
    resolver: zodResolver(nodeSchema),
    defaultValues: {
      title: "",
      description: "",
      notes: "",
      status: "pending",
      priority: "medium",
      due_date: "",
      completed: false,
      collapsed: false,
    },
  });

  const watchedStatus = useWatch({ control: form.control, name: "status" });
  const watchedPriority = useWatch({ control: form.control, name: "priority" });

  useEffect(() => {
    if (!node) return;

    form.reset({
      title: node.title,
      description: node.description ?? "",
      notes: node.notes ?? "",
      status: node.status,
      priority: node.priority,
      due_date: node.due_date?.slice(0, 10) ?? "",
      completed: node.completed,
      collapsed: node.collapsed,
    });
  }, [node, form]);

  useEffect(() => {
    setLocalItems(checkItems);
  }, [checkItems]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const checkProgress = useMemo(() => {
    if (!localItems.length) return 0;
    const done = localItems.filter((item) => item.completed).length;
    return Math.round((done / localItems.length) * 100);
  }, [localItems]);

  if (!node) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Selecione um bloco para abrir detalhes.
      </div>
    );
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = localItems.findIndex((item) => item.id === active.id);
    const newIndex = localItems.findIndex((item) => item.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const next = arrayMove(localItems, oldIndex, newIndex);
    setLocalItems(next);
    await onReorderCheckItems(next.map((item) => item.id));
  };

  const submit = form.handleSubmit(async (values) => {
    await onSaveNode(node.id, values);
  });

  return (
    <div className="space-y-4">
      <form className="space-y-3" onSubmit={submit}>
        <div>
          <label className="mb-1 block text-sm font-medium">Titulo</label>
          <Input {...form.register("title")} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Descricao</label>
          <Textarea {...form.register("description")} rows={2} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Observacoes</label>
          <Textarea {...form.register("notes")} rows={6} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Status</label>
            <Select options={STATUS_OPTIONS} {...form.register("status")} value={watchedStatus} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Prioridade</label>
            <Select options={PRIORITY_OPTIONS} {...form.register("priority")} value={watchedPriority} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Prazo</label>
          <Input type="date" {...form.register("due_date")} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit">Salvar bloco</Button>
          <Button onClick={() => onDeleteNode(node.id)} type="button" variant="danger">
            Excluir bloco
          </Button>
        </div>
      </form>

      <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">Checklist interno</h4>
          <span className="text-xs text-slate-500">{checkProgress}%</span>
        </div>

        <div className="flex gap-2">
          <Input
            onChange={(event) => setNewCheck(event.target.value)}
            onKeyDown={async (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (newCheck.trim()) {
                  await onCreateCheckItem(node.id, newCheck.trim());
                  setNewCheck("");
                }
              }
            }}
            placeholder="Digite e pressione Enter"
            value={newCheck}
          />
          <Button
            onClick={async () => {
              if (newCheck.trim()) {
                await onCreateCheckItem(node.id, newCheck.trim());
                setNewCheck("");
              }
            }}
            type="button"
            variant="secondary"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd} sensors={sensors}>
          <SortableContext items={localItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {localItems.map((item) => (
                <SortableCheckItem
                  item={item}
                  key={item.id}
                  onDelete={onDeleteCheckItem}
                  onEdit={onEditCheckItem}
                  onToggle={onToggleCheckItem}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </section>
    </div>
  );
}
