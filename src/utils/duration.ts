import type { DelayConfig, WorkflowEdge, WorkflowNode } from '../types/workflow';

function delayToHours(config: DelayConfig): number {
  const duration = Math.max(0, Number(config.duration) || 0);
  if (config.unit === 'minutes') return duration / 60;
  if (config.unit === 'hours') return duration;
  return duration * 24;
}

/**
 * Estimates total campaign duration along the longest connected path from any trigger.
 */
export function estimateCampaignDuration(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): { label: string; minDays: number; maxDays: number } {
  if (nodes.length === 0) {
    return { label: '0 days', minDays: 0, maxDays: 0 };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, string[]>();
  for (const edge of edges) {
    const targets = adj.get(edge.source) ?? [];
    targets.push(edge.target);
    adj.set(edge.source, targets);
  }

  const triggers = nodes.filter((n) => n.data.category === 'triggers');
  const roots = triggers.length > 0 ? triggers : [nodes[0]];

  const dfsMaxHours = (nodeId: string, stack: Set<string>): number => {
    if (stack.has(nodeId)) return 0;
    const node = nodeMap.get(nodeId);
    if (!node) return 0;

    const ownHours =
      node.data.kind === 'delay'
        ? delayToHours(node.data.config as DelayConfig)
        : 0;

    const nextStack = new Set(stack);
    nextStack.add(nodeId);

    const children = adj.get(nodeId) ?? [];
    if (children.length === 0) {
      return ownHours;
    }

    let maxChild = 0;
    for (const childId of children) {
      const hours = dfsMaxHours(childId, nextStack);
      if (hours > maxChild) maxChild = hours;
    }

    return ownHours + maxChild;
  };

  let maxHours = 0;
  for (const root of roots) {
    const h = dfsMaxHours(root.id, new Set());
    if (h > maxHours) maxHours = h;
  }

  if (maxHours === 0) {
    return { label: 'Immediate', minDays: 0, maxDays: 0 };
  }

  if (maxHours < 1) {
    const mins = Math.max(1, Math.round(maxHours * 60));
    return {
      label: `~${mins} min`,
      minDays: 0,
      maxDays: 1,
    };
  }

  if (maxHours < 24) {
    const roundedHours = Math.round(maxHours * 10) / 10;
    return {
      label: `~${roundedHours} hr${roundedHours === 1 ? '' : 's'}`,
      minDays: 0,
      maxDays: 1,
    };
  }

  const days = Math.round((maxHours / 24) * 10) / 10;
  return {
    label: `~${days} day${days === 1 ? '' : 's'}`,
    minDays: Math.floor(days),
    maxDays: Math.ceil(days),
  };
}
