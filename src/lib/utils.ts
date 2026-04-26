import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNowStrict, formatRelative } from "date-fns";
import { ptBR } from "date-fns/locale";
import { NodeCheckItem, NodeItem, NodeWithMeta, TaskPriority, TaskStatus } from "@/types/domain";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return formatRelative(date, new Date(), { locale: ptBR });
}

export function formatDistanceDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return formatDistanceToNowStrict(date, { addSuffix: true, locale: ptBR });
}

export function statusLabel(status: TaskStatus) {
  const labels: Record<TaskStatus, string> = {
    pending: "Pendente",
    in_progress: "Em andamento",
    done: "Concluido",
    review: "Revisar",
    blocked: "Bloqueado",
  };
  return labels[status];
}

export function priorityLabel(priority: TaskPriority) {
  const labels: Record<TaskPriority, string> = {
    low: "Baixa",
    medium: "Media",
    high: "Alta",
    urgent: "Urgente",
  };
  return labels[priority];
}

export function statusClass(status: TaskStatus) {
  const classes: Record<TaskStatus, string> = {
    pending: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    in_progress: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-900",
    done: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900",
    review: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-900",
    blocked: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-900",
  };
  return classes[status];
}

export function priorityClass(priority: TaskPriority) {
  const classes: Record<TaskPriority, string> = {
    low: "text-slate-600 dark:text-slate-300",
    medium: "text-blue-700 dark:text-blue-300",
    high: "text-orange-700 dark:text-orange-300",
    urgent: "text-rose-700 dark:text-rose-300 font-semibold",
  };
  return classes[priority];
}

export function calculateProjectProgress(nodes: Pick<NodeItem, "completed">[]) {
  if (!nodes.length) return 0;
  const completed = nodes.filter((node) => node.completed).length;
  return Math.round((completed / nodes.length) * 100);
}

export function buildTree(nodes: NodeItem[], checkItems: NodeCheckItem[] = []) {
  const byParent = new Map<string | null, NodeItem[]>();
  const checksByNode = new Map<string, NodeCheckItem[]>();

  nodes.forEach((node) => {
    const list = byParent.get(node.parent_id) ?? [];
    list.push(node);
    byParent.set(node.parent_id, list);
  });

  checkItems.forEach((item) => {
    const list = checksByNode.get(item.node_id) ?? [];
    list.push(item);
    checksByNode.set(item.node_id, list);
  });

  byParent.forEach((items) => items.sort((a, b) => a.position - b.position));
  checksByNode.forEach((items) => items.sort((a, b) => a.position - b.position));

  const walk = (parentId: string | null, depth: number): NodeWithMeta[] => {
    const children = byParent.get(parentId) ?? [];

    return children.map((node) => {
      const nested = walk(node.id, depth + 1);
      const completedChildren = nested.filter((child) => child.completed).length;
      const progress = nested.length
        ? Math.round((completedChildren / nested.length) * 100)
        : node.completed
          ? 100
          : 0;

      return {
        ...node,
        children: nested,
        checkItems: checksByNode.get(node.id) ?? [],
        depth,
        childCount: nested.length,
        completedChildren,
        progress,
      };
    });
  };

  return walk(null, 0);
}

export function flattenTree<T extends { children?: T[] }>(nodes: T[]): T[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children ?? [])]);
}

export function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseDateKey(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}
