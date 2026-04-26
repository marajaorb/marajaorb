import type { NodeWithMeta } from "@/types/domain";
import { NodeCard } from "@/components/nodes/node-card";

interface NodeOrgViewProps {
  nodes: NodeWithMeta[];
  selectedNodeId?: string | null;
  onToggleCollapse: (node: NodeWithMeta) => void;
  onToggleCompleted: (node: NodeWithMeta) => void;
  onAddChild: (node: NodeWithMeta) => void;
  onDuplicate: (node: NodeWithMeta) => void;
  onDelete: (node: NodeWithMeta) => void;
  onOpenDetails: (node: NodeWithMeta) => void;
}

function OrgBranch({
  node,
  selectedNodeId,
  onToggleCollapse,
  onToggleCompleted,
  onAddChild,
  onDuplicate,
  onDelete,
  onOpenDetails,
}: {
  node: NodeWithMeta;
  selectedNodeId?: string | null;
  onToggleCollapse: (node: NodeWithMeta) => void;
  onToggleCompleted: (node: NodeWithMeta) => void;
  onAddChild: (node: NodeWithMeta) => void;
  onDuplicate: (node: NodeWithMeta) => void;
  onDelete: (node: NodeWithMeta) => void;
  onOpenDetails: (node: NodeWithMeta) => void;
}) {
  return (
    <div className="flex min-w-[260px] flex-col items-center gap-4">
      <div className="w-full max-w-sm">
        <NodeCard
          node={node}
          onAddChild={onAddChild}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onOpenDetails={onOpenDetails}
          onToggleCollapse={onToggleCollapse}
          onToggleCompleted={onToggleCompleted}
          selected={selectedNodeId === node.id}
        />
      </div>

      {!node.collapsed && node.children.length ? (
        <div className="relative flex flex-wrap items-start justify-center gap-4 pt-4">
          <span className="absolute -top-2 h-4 w-px bg-slate-300 dark:bg-slate-700" />
          {node.children.map((child) => (
            <OrgBranch
              key={child.id}
              node={child}
              onAddChild={onAddChild}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onOpenDetails={onOpenDetails}
              onToggleCollapse={onToggleCollapse}
              onToggleCompleted={onToggleCompleted}
              selectedNodeId={selectedNodeId}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function NodeOrgView({
  nodes,
  selectedNodeId,
  onToggleCollapse,
  onToggleCompleted,
  onAddChild,
  onDuplicate,
  onDelete,
  onOpenDetails,
}: NodeOrgViewProps) {
  return (
    <div className="grid-bg min-h-[500px] overflow-auto rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex min-w-max flex-wrap items-start justify-center gap-8">
        {nodes.map((node) => (
          <OrgBranch
            key={node.id}
            node={node}
            onAddChild={onAddChild}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            onOpenDetails={onOpenDetails}
            onToggleCollapse={onToggleCollapse}
            onToggleCompleted={onToggleCompleted}
            selectedNodeId={selectedNodeId}
          />
        ))}
      </div>
    </div>
  );
}
