import { useReactFlow, useViewport } from '@xyflow/react';
import {
  Check,
  ChevronRight,
  Eye,
  Maximize2,
  PanelLeft,
  Pencil,
  Play,
  Redo2,
  Rocket,
  SlidersHorizontal,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { validateWorkflow } from '../../utils/validation';

interface TopHeaderProps {
  libraryOpen: boolean;
  onToggleLibrary: () => void;
  onOpenMobileInspector: () => void;
}

export function TopHeader({
  libraryOpen,
  onToggleLibrary,
  onOpenMobileInspector,
}: TopHeaderProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();

  const campaignName = useWorkflowStore((s) => s.campaignName);
  const campaignStatus = useWorkflowStore((s) => s.campaignStatus);
  const saveState = useWorkflowStore((s) => s.saveState);
  const renameCampaign = useWorkflowStore((s) => s.renameCampaign);
  const undo = useWorkflowStore((s) => s.undo);
  const redo = useWorkflowStore((s) => s.redo);
  const past = useWorkflowStore((s) => s.past);
  const future = useWorkflowStore((s) => s.future);
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const isTesting = useWorkflowStore((s) => s.isTesting);
  const setTestingState = useWorkflowStore((s) => s.setTestingState);
  const setPreviewOpen = useWorkflowStore((s) => s.setPreviewOpen);
  const setLaunchModalOpen = useWorkflowStore((s) => s.setLaunchModalOpen);
  const focusNode = useWorkflowStore((s) => s.focusNode);
  const addToast = useWorkflowStore((s) => s.addToast);

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(campaignName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftName(campaignName);
  }, [campaignName]);

  useEffect(() => {
    if (isEditingName) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditingName]);

  const validation = useMemo(
    () => validateWorkflow(nodes, edges),
    [nodes, edges]
  );

  const commitName = () => {
    setIsEditingName(false);
    if (draftName.trim()) {
      renameCampaign(draftName);
    } else {
      setDraftName(campaignName);
    }
  };

  const handleTestWorkflow = () => {
    if (isTesting) return;

    if (!validation.isValid) {
      const firstError = validation.errors[0];
      if (firstError?.nodeId) {
        focusNode(firstError.nodeId);
      }
      addToast({
        type: 'error',
        title: 'Cannot simulate workflow yet',
        description:
          firstError?.message ?? 'Resolve validation errors before testing.',
      });
      return;
    }

    // Build simple BFS traversal order from trigger(s)
    const triggers = nodes.filter((n) => n.data.category === 'triggers');
    const adj = new Map<string, string[]>();
    for (const edge of edges) {
      const list = adj.get(edge.source) ?? [];
      list.push(edge.target);
      adj.set(edge.source, list);
    }

    const order: string[] = [];
    const seen = new Set<string>();
    const queue = triggers.map((t) => t.id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (seen.has(current)) continue;
      seen.add(current);
      order.push(current);
      for (const next of adj.get(current) ?? []) {
        if (!seen.has(next)) queue.push(next);
      }
    }

    if (order.length === 0) {
      addToast({
        type: 'warning',
        title: 'Nothing to simulate',
        description: 'Connect nodes to a trigger to test execution.',
      });
      return;
    }

    setTestingState(true, order[0]);
    addToast({
      type: 'info',
      title: 'Running dry-run simulation',
      description: `Stepping through ${order.length} connected workflow steps...`,
    });

    let idx = 0;
    const interval = setInterval(() => {
      idx += 1;
      if (idx >= order.length) {
        clearInterval(interval);
        setTestingState(false, null);
        addToast({
          type: 'success',
          title: 'Workflow test passed',
          description: `Simulated ${order.length} nodes with zero runtime blocks.`,
        });
        return;
      }
      setTestingState(true, order[idx]);
    }, 520);
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E7EAF0] bg-white px-3 lg:gap-3 lg:px-4">
      {/* Left: Library toggle, Breadcrumb, Editable Title, Status */}
      <div className="flex min-w-0 flex-1 items-center gap-2 lg:gap-2.5">
        <button
          type="button"
          onClick={onToggleLibrary}
          title={libraryOpen ? 'Hide node library' : 'Show node library'}
          aria-label={libraryOpen ? 'Hide node library' : 'Show node library'}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E7EAF0] bg-white text-[#697386] transition-colors hover:bg-[#F7F8FA] hover:text-[#171923]"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="hidden items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#697386] lg:flex">
            <span>Campaigns</span>
            <ChevronRight className="h-3 w-3 shrink-0 text-[#A3ACB9]" />
            <span>New Campaign</span>
          </div>

          <div className="flex min-w-0 items-center gap-2">
            {isEditingName ? (
              <input
                ref={inputRef}
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                  if (e.key === 'Escape') {
                    setDraftName(campaignName);
                    setIsEditingName(false);
                  }
                }}
                aria-label="Campaign name"
                className="h-6 w-40 max-w-full rounded border border-indigo-500 bg-white px-1.5 text-sm font-semibold text-[#171923] outline-none sm:w-56 lg:w-64"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                title="Click to rename campaign"
                className="group flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left hover:bg-[#F7F8FA]"
              >
                <h1 className="truncate text-sm font-semibold text-[#171923]">
                  {campaignName}
                </h1>
                <Pencil className="h-3 w-3 shrink-0 text-[#9AA2B1] opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            )}

            <span
              className={`hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium lg:inline-flex ${
                campaignStatus === 'active'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#E7EAF0] bg-[#F7F8FA] text-[#697386]'
              }`}
            >
              {campaignStatus === 'active' ? 'Active' : 'Draft'}
              <span className="text-[#CBD5E1]">·</span>
              {saveState === 'saving' ? (
                <span>Saving…</span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-emerald-700">
                  <Check className="h-3 w-3" />
                  Saved
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Undo/Redo, Zoom, Preview, Test, Launch */}
      <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
        {/* Undo / Redo */}
        <div className="flex items-center rounded-lg border border-[#E7EAF0] bg-white p-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#697386] transition-colors hover:bg-[#F7F8FA] hover:text-[#171923] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#697386] transition-colors hover:bg-[#F7F8FA] hover:text-[#171923] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="hidden items-center rounded-lg border border-[#E7EAF0] bg-white p-0.5 xl:flex">
          <button
            type="button"
            onClick={() => zoomOut({ duration: 150 })}
            title="Zoom out"
            aria-label="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center text-[11.5px] font-medium tabular-nums text-[#697386]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomIn({ duration: 150 })}
            title="Zoom in"
            aria-label="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitView({ padding: 0.2, duration: 250 })}
            title="Fit workflow to screen"
            aria-label="Fit to view"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Preview */}
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="hidden h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[12.5px] font-medium text-[#171923] transition-colors hover:bg-[#F7F8FA] sm:inline-flex"
        >
          <Eye className="h-3.5 w-3.5 text-[#697386]" />
          <span>Preview</span>
        </button>

        {/* Test Workflow */}
        <button
          type="button"
          onClick={handleTestWorkflow}
          disabled={isTesting}
          aria-label="Test workflow simulation"
          className="hidden h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[12.5px] font-medium text-[#171923] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60 md:inline-flex"
        >
          <Play
            className={`h-3.5 w-3.5 ${
              isTesting ? 'animate-pulse text-indigo-600' : 'text-[#697386]'
            }`}
          />
          <span>
            {isTesting ? 'Testing…' : 'Test'}
            <span className="hidden xl:inline"> Workflow</span>
          </span>
        </button>

        {/* Inspector Drawer Toggle (visible below lg) */}
        <button
          type="button"
          onClick={onOpenMobileInspector}
          title="Open inspector panel"
          aria-label="Open inspector panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7EAF0] bg-white text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923] lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>

        {/* Launch Campaign CTA */}
        <button
          type="button"
          onClick={() => setLaunchModalOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-[12.5px] font-semibold text-white shadow-xs transition-all hover:bg-indigo-700 active:scale-[0.99]"
        >
          <Rocket className="h-3.5 w-3.5" />
          <span>
            Launch<span className="hidden sm:inline"> Campaign</span>
          </span>
        </button>
      </div>
    </header>
  );
}
