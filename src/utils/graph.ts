import type { WorkflowEdge } from '../types/workflow';

/**
 * Checks whether adding an edge source -> target would create a directed cycle.
 */
export function wouldCreateCycle(
  edges: WorkflowEdge[],
  source: string,
  target: string
): boolean {
  if (source === target) return true;
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.source) ?? [];
    list.push(e.target);
    adj.set(e.source, list);
  }

  const visited = new Set<string>();
  const stack = [target];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === source) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adj.get(curr) ?? []) {
      if (!visited.has(next)) stack.push(next);
    }
  }
  return false;
}
