"use client";

import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { NodeWithMeta } from "@/types/domain";
import { NodeCard } from "@/components/nodes/node-card";

interface NodeTreeViewProps {
  nodes: NodeWithMeta[];
  selectedNodeId?: string | null;
  onToggleCollapse: (node: NodeWithMeta) => void;
  onToggleCompleted: (node: NodeWithMeta) => void;
  onAddChild: (node: NodeWithMeta) => void;
  onDuplicate: (node: NodeWithMeta) => void;
  onDelete: (node: NodeWithMeta) => void;
  onOpenDetails: (node: NodeWithMeta) => void;
  onReorderRootNodes: (orderedIds: string[]) => Promise<void>;
}

function SortableRootNode({
  node,
  children,
}: {
  node: NodeWithMeta;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: node.id });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
        {children}
      </div>
    </div>
  );
}

export function NodeTreeView({
  nodes,
  selectedNodeId,
  onToggleCollapse,
  onToggleCompleted,
  onAddChild,
  onDuplicate,
  onDelete,
  onOpenDetails,
  onReorderRootNodes,
}: NodeTreeViewProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const renderNode = (node: NodeWithMeta, isRoot = false) => {
    const card = (
      <NodeCard
        compact={!isRoot}
        node={node}
        onAddChild={onAddChild}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        onOpenDetails={onOpenDetails}
        onToggleCollapse={onToggleCollapse}
        onToggleCompleted={onToggleCompleted}
        selected={selectedNodeId === node.id}
      />
    );

    return (
      <div className="space-y-2" key={node.id}>
        {isRoot ? <SortableRootNode node={node}>{card}</SortableRootNode> : card}

        {!node.collapsed && node.children.length ? (
          <div className="ml-4 border-l border-dashed border-slate-300 pl-3 dark:border-slate-700">
            {node.children.map((child) => renderNode(child))}
          </div>
        ) : null}
      </div>
    );
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = nodes.findIndex((node) => node.id === active.id);
    const newIndex = nodes.findIndex((node) => node.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const next = arrayMove(nodes, oldIndex, newIndex);
    await onReorderRootNodes(next.map((node) => node.id));
  };

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd} sensors={sensors}>
      <SortableContext items={nodes.map((node) => node.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">{nodes.map((node) => renderNode(node, true))}</div>
      </SortableContext>
    </DndContext>
  );
}
