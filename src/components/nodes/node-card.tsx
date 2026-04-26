import { CalendarClock, CheckSquare, ChevronDown, ChevronRight, CirclePlus, Copy, GripVertical, ListChecks, Pencil, Trash2 } from "lucide-react";
import type { NodeWithMeta } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn, formatRelativeDate, priorityClass, priorityLabel, statusClass, statusLabel } from "@/lib/utils";

interface NodeCardProps {
  node: NodeWithMeta;
  selected?: boolean;
  compact?: boolean;
  onToggleCollapse: (node: NodeWithMeta) => void;
  onToggleCompleted: (node: NodeWithMeta) => void;
  onAddChild: (node: NodeWithMeta) => void;
  onDuplicate: (node: NodeWithMeta) => void;
  onDelete: (node: NodeWithMeta) => void;
  onOpenDetails: (node: NodeWithMeta) => void;
}

export function NodeCard({
  node,
  selected,
  compact = false,
  onToggleCollapse,
  onToggleCompleted,
  onAddChild,
  onDuplicate,
  onDelete,
  onOpenDetails,
}: NodeCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-3 shadow-sm transition dark:bg-slate-950/70",
        selected ? "border-teal-400 ring-2 ring-teal-600/20" : "border-slate-200 dark:border-slate-800",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-1 items-start gap-2">
          <button
            className="mt-1 rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => onToggleCollapse(node)}
            type="button"
          >
            {node.children.length ? (
              node.collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
            ) : (
              <span className="block h-4 w-4" />
            )}
          </button>

          <button
            className={cn(
              "mt-1 h-5 w-5 rounded-md border transition",
              node.completed
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900",
            )}
            onClick={() => onToggleCompleted(node)}
            type="button"
          >
            {node.completed ? <CheckSquare className="h-4 w-4" /> : null}
          </button>

          <div className="min-w-0 flex-1">
            <h3 className={cn("text-sm font-semibold text-slate-900 dark:text-slate-100", node.completed && "opacity-70 line-through")}>
              {node.title}
            </h3>
            {node.description ? <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{node.description}</p> : null}

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <Badge className={statusClass(node.status)}>{statusLabel(node.status)}</Badge>
              <span className={cn("font-medium", priorityClass(node.priority))}>{priorityLabel(node.priority)}</span>
              {node.due_date ? (
                <span className="inline-flex items-center text-slate-500 dark:text-slate-400">
                  <CalendarClock className="mr-1 h-3.5 w-3.5" />
                  {formatRelativeDate(node.due_date)}
                </span>
              ) : null}
              {node.checkItems.length ? (
                <span className="inline-flex items-center text-slate-500 dark:text-slate-400">
                  <ListChecks className="mr-1 h-3.5 w-3.5" />
                  {node.checkItems.filter((item) => item.completed).length}/{node.checkItems.length}
                </span>
              ) : null}
            </div>

            {node.children.length ? (
              <div className="mt-2">
                <p className="mb-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {node.completedChildren} de {node.childCount} concluidos - {node.progress}%
                </p>
                <Progress value={node.progress} />
              </div>
            ) : null}
          </div>
        </div>

        <div className={cn("flex shrink-0 items-center gap-1", compact && "flex-col")}> 
          <Button onClick={() => onAddChild(node)} size="icon" title="Adicionar subnivel" variant="ghost">
            <CirclePlus className="h-4 w-4" />
          </Button>
          <Button onClick={() => onOpenDetails(node)} size="icon" title="Editar" variant="ghost">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button onClick={() => onDuplicate(node)} size="icon" title="Duplicar" variant="ghost">
            <Copy className="h-4 w-4" />
          </Button>
          <Button onClick={() => onDelete(node)} size="icon" title="Excluir" variant="ghost">
            <Trash2 className="h-4 w-4" />
          </Button>
          <GripVertical className="h-4 w-4 text-slate-400" />
        </div>
      </div>
    </div>
  );
}
