import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react';
import { create } from 'zustand';
import {
  DEFAULT_CAMPAIGN_NAME,
  INITIAL_EDGES,
  INITIAL_NODES,
} from '../data/initialWorkflow';
import { getCatalogItem } from '../data/nodeCatalog';
import type {
  AppNavSection,
  ToastItem,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeConfig,
  WorkflowNodeData,
  WorkflowNodeKind,
} from '../types/workflow';
import { autoLayoutWorkflow } from '../utils/layout';

const STORAGE_KEY = 'ampliflow_workflow_v2';
const MAX_HISTORY = 40;

interface HistorySnapshot {
  campaignName: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

interface PersistedState {
  campaignName: string;
  campaignStatus: 'draft' | 'active';
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  savedAt: string;
}

function cloneSnapshot(
  campaignName: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): HistorySnapshot {
  return {
    campaignName,
    nodes: structuredClone(nodes),
    edges: structuredClone(edges),
  };
}

function loadPersistedWorkflow(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (
      typeof parsed.campaignName === 'string' &&
      Array.isArray(parsed.nodes) &&
      Array.isArray(parsed.edges)
    ) {
      return {
        campaignName: parsed.campaignName || DEFAULT_CAMPAIGN_NAME,
        campaignStatus: parsed.campaignStatus === 'active' ? 'active' : 'draft',
        nodes: parsed.nodes,
        edges: parsed.edges,
        savedAt: parsed.savedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function persistWorkflow(payload: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function resolveBranchData(sourceHandle?: string | null): {
  branchLabel?: string;
  branchType?: 'yes' | 'no' | 'a' | 'b';
} {
  if (sourceHandle === 'yes') return { branchLabel: 'Yes', branchType: 'yes' };
  if (sourceHandle === 'no') return { branchLabel: 'No', branchType: 'no' };
  if (sourceHandle === 'a') return { branchLabel: 'Variant A', branchType: 'a' };
  if (sourceHandle === 'b') return { branchLabel: 'Variant B', branchType: 'b' };
  return {};
}

interface WorkflowStore {
  activeNav: AppNavSection;
  setActiveNav: (nav: AppNavSection) => void;

  campaignName: string;
  campaignStatus: 'draft' | 'active';
  saveState: 'saved' | 'saving';
  lastSavedAt: string;

  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  selectedNodeId: string | null;

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  isTesting: boolean;
  activeTestNodeId: string | null;

  isPreviewOpen: boolean;
  isLaunchModalOpen: boolean;

  toasts: ToastItem[];

  setSelectedNodeId: (id: string | null) => void;
  setPreviewOpen: (open: boolean) => void;
  setLaunchModalOpen: (open: boolean) => void;

  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  renameCampaign: (name: string) => void;
  onNodesChange: (changes: NodeChange<WorkflowNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<WorkflowEdge>[]) => void;
  onConnect: (connection: Connection) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  addNodeFromCatalog: (
    kind: WorkflowNodeKind,
    position: { x: number; y: number },
    options?: { connectFromNodeId?: string; sourceHandle?: string | null }
  ) => WorkflowNode;

  updateNodeConfig: (
    nodeId: string,
    updates: { label?: string; description?: string; config?: WorkflowNodeConfig }
  ) => void;

  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => void;
  deleteEdge: (edgeId: string) => void;

  resetToSampleWorkflow: () => void;
  autoLayout: () => void;
  setTestingState: (isTesting: boolean, activeNodeId: string | null) => void;
  launchCampaign: () => void;
}

const persisted = loadPersistedWorkflow();
const initialCampaignName = persisted?.campaignName ?? DEFAULT_CAMPAIGN_NAME;
const initialNodes = persisted?.nodes ?? INITIAL_NODES;
const initialEdges = persisted?.edges ?? INITIAL_EDGES;
const initialStatus = persisted?.campaignStatus ?? 'draft';
const initialSavedAt = persisted?.savedAt ?? new Date().toISOString();

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(
  set: (partial: Partial<WorkflowStore>) => void,
  get: () => WorkflowStore
) {
  set({ saveState: 'saving' });
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const state = get();
    const now = new Date().toISOString();
    persistWorkflow({
      campaignName: state.campaignName,
      campaignStatus: state.campaignStatus,
      nodes: state.nodes,
      edges: state.edges,
      savedAt: now,
    });
    set({ saveState: 'saved', lastSavedAt: now });
  }, 220);
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  activeNav: 'campaigns',
  setActiveNav: (nav) => set({ activeNav: nav }),

  campaignName: initialCampaignName,
  campaignStatus: initialStatus,
  saveState: 'saved',
  lastSavedAt: initialSavedAt,

  nodes: initialNodes,
  edges: initialEdges,
  selectedNodeId: null,

  past: [],
  future: [],

  isTesting: false,
  activeTestNodeId: null,

  isPreviewOpen: false,
  isLaunchModalOpen: false,

  toasts: [],

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setPreviewOpen: (open) => set({ isPreviewOpen: open }),
  setLaunchModalOpen: (open) => set({ isLaunchModalOpen: open }),

  addToast: (toast) => {
    const id = createId('toast');
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  pushHistory: () => {
    const { campaignName, nodes, edges, past } = get();
    const snapshot = cloneSnapshot(campaignName, nodes, edges);
    set({
      past: [...past.slice(-(MAX_HISTORY - 1)), snapshot],
      future: [],
    });
  },

  undo: () => {
    const { past, future, campaignName, nodes, edges } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const currentSnapshot = cloneSnapshot(campaignName, nodes, edges);
    set({
      campaignName: previous.campaignName,
      nodes: previous.nodes,
      edges: previous.edges,
      past: past.slice(0, -1),
      future: [currentSnapshot, ...future.slice(0, MAX_HISTORY - 1)],
      selectedNodeId:
        previous.nodes.some((n) => n.id === get().selectedNodeId)
          ? get().selectedNodeId
          : null,
    });
    schedulePersist(set, get);
    get().addToast({ type: 'info', title: 'Undid last change' });
  },

  redo: () => {
    const { past, future, campaignName, nodes, edges } = get();
    if (future.length === 0) return;
    const next = future[0];
    const currentSnapshot = cloneSnapshot(campaignName, nodes, edges);
    set({
      campaignName: next.campaignName,
      nodes: next.nodes,
      edges: next.edges,
      past: [...past.slice(-(MAX_HISTORY - 1)), currentSnapshot],
      future: future.slice(1),
      selectedNodeId:
        next.nodes.some((n) => n.id === get().selectedNodeId)
          ? get().selectedNodeId
          : null,
    });
    schedulePersist(set, get);
    get().addToast({ type: 'info', title: 'Redid change' });
  },

  renameCampaign: (name) => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === get().campaignName) return;
    get().pushHistory();
    set({ campaignName: trimmed });
    schedulePersist(set, get);
  },

  onNodesChange: (changes) => {
    const hasRemove = changes.some((c) => c.type === 'remove');
    if (hasRemove) {
      get().pushHistory();
    }
    set((state) => {
      const nextNodes = applyNodeChanges(changes, state.nodes);
      const removedIds = new Set(
        changes.filter((c) => c.type === 'remove').map((c) => c.id)
      );
      const nextEdges =
        removedIds.size > 0
          ? state.edges.filter(
              (e) => !removedIds.has(e.source) && !removedIds.has(e.target)
            )
          : state.edges;

      const selectedStillExists =
        state.selectedNodeId && nextNodes.some((n) => n.id === state.selectedNodeId);

      return {
        nodes: nextNodes,
        edges: nextEdges,
        selectedNodeId: selectedStillExists ? state.selectedNodeId : null,
      };
    });

    if (changes.some((c) => c.type !== 'select')) {
      schedulePersist(set, get);
    }
  },

  onEdgesChange: (changes) => {
    const hasRemove = changes.some((c) => c.type === 'remove');
    if (hasRemove) {
      get().pushHistory();
    }
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
    }));
    if (changes.some((c) => c.type !== 'select')) {
      schedulePersist(set, get);
    }
  },

  onConnect: (connection) => {
    if (!connection.source || !connection.target) return;
    if (connection.source === connection.target) return;
    get().pushHistory();

    const branchData = resolveBranchData(connection.sourceHandle);
    const newEdge: WorkflowEdge = {
      ...connection,
      id: createId('edge'),
      type: 'workflowEdge',
      animated: branchData.branchType === 'yes',
      data: branchData,
    };

    set((state) => {
      // If connecting from a branch handle, replace any existing edge on that exact handle
      const filteredEdges = connection.sourceHandle
        ? state.edges.filter(
            (e) =>
              !(
                e.source === connection.source &&
                e.sourceHandle === connection.sourceHandle
              )
          )
        : state.edges;
      return {
        edges: addEdge(newEdge, filteredEdges),
      };
    });
    schedulePersist(set, get);
  },

  addNodeFromCatalog: (kind, position, options) => {
    get().pushHistory();
    const item = getCatalogItem(kind);
    const newNode: WorkflowNode = {
      id: createId('node'),
      type: 'workflowNode',
      position,
      data: {
        kind: item.kind,
        category: item.category,
        visualGroup: item.visualGroup,
        label: item.label,
        description: item.shortDescription,
        config: structuredClone(item.defaultConfig),
      },
    };

    set((state) => {
      let nextEdges = state.edges;
      if (options?.connectFromNodeId) {
        const branchData = resolveBranchData(options.sourceHandle);
        const edge: WorkflowEdge = {
          id: createId('edge'),
          source: options.connectFromNodeId,
          sourceHandle: options.sourceHandle ?? undefined,
          target: newNode.id,
          type: 'workflowEdge',
          animated: branchData.branchType === 'yes',
          data: branchData,
        };
        nextEdges = [...state.edges, edge];
      }
      return {
        nodes: [...state.nodes, newNode],
        edges: nextEdges,
        selectedNodeId: newNode.id,
      };
    });
    schedulePersist(set, get);
    return newNode;
  },

  updateNodeConfig: (nodeId, updates) => {
    get().pushHistory();
    set((state) => ({
      nodes: state.nodes.map((node) => {
        if (node.id !== nodeId) return node;
        const nextData: WorkflowNodeData = {
          ...node.data,
          ...(updates.label !== undefined ? { label: updates.label } : {}),
          ...(updates.description !== undefined
            ? { description: updates.description }
            : {}),
          ...(updates.config !== undefined
            ? { config: structuredClone(updates.config) }
            : {}),
        };
        return {
          ...node,
          data: nextData,
        };
      }),
    }));
    schedulePersist(set, get);
    get().addToast({
      type: 'success',
      title: 'Step configuration saved',
    });
  },

  deleteNode: (nodeId) => {
    const target = get().nodes.find((n) => n.id === nodeId);
    if (!target) return;
    get().pushHistory();
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter(
        (e) => e.source !== nodeId && e.target !== nodeId
      ),
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    }));
    schedulePersist(set, get);
    get().addToast({
      type: 'info',
      title: `Removed "${target.data.label}"`,
    });
  },

  duplicateNode: (nodeId) => {
    const source = get().nodes.find((n) => n.id === nodeId);
    if (!source) return;
    get().pushHistory();
    const copy: WorkflowNode = {
      ...structuredClone(source),
      id: createId('node'),
      selected: false,
      position: {
        x: source.position.x + 48,
        y: source.position.y + 48,
      },
      data: {
        ...structuredClone(source.data),
        label: `${source.data.label} (Copy)`,
      },
    };
    set((state) => ({
      nodes: [...state.nodes, copy],
      selectedNodeId: copy.id,
    }));
    schedulePersist(set, get);
    get().addToast({
      type: 'success',
      title: `Duplicated "${source.data.label}"`,
    });
  },

  deleteEdge: (edgeId) => {
    get().pushHistory();
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== edgeId),
    }));
    schedulePersist(set, get);
  },

  resetToSampleWorkflow: () => {
    get().pushHistory();
    set({
      campaignName: DEFAULT_CAMPAIGN_NAME,
      campaignStatus: 'draft',
      nodes: structuredClone(INITIAL_NODES),
      edges: structuredClone(INITIAL_EDGES),
      selectedNodeId: null,
    });
    schedulePersist(set, get);
    get().addToast({
      type: 'info',
      title: 'Restored sample campaign workflow',
      description: 'Loaded "SaaS Founder Outreach" template.',
    });
  },

  autoLayout: () => {
    const { nodes, edges } = get();
    if (nodes.length === 0) return;
    get().pushHistory();
    set({
      nodes: autoLayoutWorkflow(nodes, edges),
    });
    schedulePersist(set, get);
    get().addToast({
      type: 'info',
      title: 'Tidied workflow layout',
    });
  },

  setTestingState: (isTesting, activeNodeId) =>
    set({ isTesting, activeTestNodeId: activeNodeId }),

  launchCampaign: () => {
    set({ campaignStatus: 'active', isLaunchModalOpen: false });
    schedulePersist(set, get);
    get().addToast({
      type: 'success',
      title: 'Campaign launched in simulation mode',
      description: `"${get().campaignName}" is now active with cloud safety pacing enabled.`,
    });
  },
}));
