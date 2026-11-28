import type { WorkflowEdge, WorkflowNode } from '../types/workflow';

const CARD_WIDTH = 276;
const DELAY_WIDTH = 256;
const COLUMN_GAP = 140;
const VERTICAL_GAP = 72;

export function getEstimatedNodeDimensions(node: WorkflowNode): {
  width: number;
  height: number;
} {
  if (node.data.visualGroup === 'delay') {
    return { width: DELAY_WIDTH, height: 68 };
  }
  if (
    node.data.visualGroup === 'condition' ||
    node.data.visualGroup === 'branch'
  ) {
    return { width: CARD_WIDTH, height: 205 };
  }
  return { width: CARD_WIDTH, height: 185 };
}

/**
 * Computes a clean top-down hierarchical layout with zero overlapping nodes.
 */
export function autoLayoutWorkflow(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): WorkflowNode[] {
  if (nodes.length === 0) return nodes;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const childrenMap = new Map<string, WorkflowEdge[]>();
  const parentCount = new Map<string, number>();

  for (const n of nodes) {
    childrenMap.set(n.id, []);
    parentCount.set(n.id, 0);
  }

  for (const e of edges) {
    if (childrenMap.has(e.source) && nodeMap.has(e.target)) {
      childrenMap.get(e.source)!.push(e);
      parentCount.set(e.target, (parentCount.get(e.target) ?? 0) + 1);
    }
  }

  // Sort outgoing branch edges so Yes / Variant A stays left and No / Variant B stays right
  for (const list of childrenMap.values()) {
    list.sort((a, b) => {
      const rank = (handle?: string | null) =>
        handle === 'yes' || handle === 'a'
          ? 0
          : handle === 'no' || handle === 'b'
            ? 1
            : 0;
      return rank(a.sourceHandle) - rank(b.sourceHandle);
    });
  }

  const roots = nodes.filter(
    (n) => (parentCount.get(n.id) ?? 0) === 0 || n.data.category === 'triggers'
  );
  const rootList = roots.length > 0 ? roots : [nodes[0]];

  const visited = new Set<string>();
  const positions = new Map<string, { x: number; y: number }>();

  const measureSubtreeWidth = (nodeId: string, seen: Set<string>): number => {
    if (seen.has(nodeId)) return CARD_WIDTH;
    const nextSeen = new Set(seen);
    nextSeen.add(nodeId);

    const out = (childrenMap.get(nodeId) ?? []).filter(
      (e) => !visited.has(e.target)
    );
    if (out.length === 0) return CARD_WIDTH;

    let total = 0;
    out.forEach((edge, i) => {
      total += measureSubtreeWidth(edge.target, nextSeen);
      if (i > 0) total += COLUMN_GAP;
    });
    return Math.max(CARD_WIDTH, total);
  };

  const placeSubtree = (nodeId: string, centerX: number, topY: number) => {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);

    const node = nodeMap.get(nodeId);
    if (!node) return;
    const dims = getEstimatedNodeDimensions(node);
    positions.set(nodeId, {
      x: Math.round(centerX - dims.width / 2),
      y: Math.round(topY),
    });

    const out = (childrenMap.get(nodeId) ?? []).filter(
      (e) => !visited.has(e.target)
    );
    if (out.length === 0) return;

    const childWidths = out.map((e) =>
      measureSubtreeWidth(e.target, new Set(visited))
    );
    const totalWidth =
      childWidths.reduce((sum, w) => sum + w, 0) +
      COLUMN_GAP * (out.length - 1);

    let cursorX = centerX - totalWidth / 2;
    const nextY = topY + dims.height + VERTICAL_GAP;

    out.forEach((edge, idx) => {
      const w = childWidths[idx];
      const childCenterX = cursorX + w / 2;
      placeSubtree(edge.target, childCenterX, nextY);
      cursorX += w + COLUMN_GAP;
    });
  };

  let rootCursorX = 480;
  for (const root of rootList) {
    if (visited.has(root.id)) continue;
    const w = measureSubtreeWidth(root.id, new Set(visited));
    placeSubtree(root.id, rootCursorX, 24);
    rootCursorX += w + COLUMN_GAP;
  }

  // Place any remaining disconnected nodes neatly to the right
  let orphanY = 24;
  for (const node of nodes) {
    if (!visited.has(node.id)) {
      const dims = getEstimatedNodeDimensions(node);
      positions.set(node.id, {
        x: Math.round(rootCursorX),
        y: Math.round(orphanY),
      });
      orphanY += dims.height + VERTICAL_GAP;
    }
  }

  return nodes.map((n) => ({
    ...n,
    position: positions.get(n.id) ?? n.position,
  }));
}
