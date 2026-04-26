import type { NodeWithMeta } from "@/types/domain";
import { NodeCard } from "@/components/nodes/node-card";

interface NodeListViewProps {
  nodes: NodeWithMeta[];
  selectedNodeId?: string | null;
  onToggleCollapse: (node: NodeWithMeta) => void;
  onToggleCompleted: (node: NodeWithMeta) => void;
  onAddChild: (node: NodeWithMeta) => void;
  onDuplicate: (node: NodeWithMeta) => void;
  onDelete: (node: NodeWithMeta) => void;
  onOpenDetails: (node: NodeWithMeta) => void;
}

function flatten(nodes: NodeWithMeta[]): NodeWithMeta[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

export function NodeListView({
  nodes,
  selectedNodeId,
  onToggleCollapse,
  onToggleCompleted,
  onAddChild,
  onDuplicate,
  onDelete,
  onOpenDetails,
}: NodeListViewProps) {
  const flattened = flatten(nodes);

  return (
    <div className="space-y-2">
      {flattened.map((node) => (
        <div key={node.id} style={{ marginLeft: `${Math.min(node.depth * 14, 80)}px` }}>
          <NodeCard
            compact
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
      ))}
    </div>
  );
}
