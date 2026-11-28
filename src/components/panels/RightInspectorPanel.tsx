import { Crosshair, X } from 'lucide-react';
import { useMemo } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { ContextualHelpPanel } from './ContextualHelpPanel';
import { NodeConfigForm } from './NodeConfigForm';

interface RightInspectorPanelProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function RightInspectorPanel({
  mobileOpen,
  onCloseMobile,
}: RightInspectorPanelProps) {
  const nodes = useWorkflowStore((s) => s.nodes);
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId);
  const focusNode = useWorkflowStore((s) => s.focusNode);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const panelContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#E7EAF0] px-4">
        <span className="text-[12.5px] font-semibold text-[#171923]">
          {selectedNode ? 'Step Configuration' : 'Campaign Guide'}
        </span>
        <div className="flex items-center gap-1">
          {selectedNode && (
            <button
              type="button"
              onClick={() => focusNode(selectedNode.id)}
              title="Locate step on canvas"
              aria-label="Locate step on canvas"
              className="rounded-md p-1 text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close panel"
            className="rounded-md p-1 text-[#697386] hover:bg-[#F7F8FA] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {selectedNode ? (
        <NodeConfigForm
          key={selectedNode.id}
          node={selectedNode}
          onCloseMobile={onCloseMobile}
        />
      ) : (
        <ContextualHelpPanel onCloseMobile={onCloseMobile} />
      )}
    </div>
  );

  return (
    <>
      {/* Desktop docked panel */}
      <aside
        aria-label="Inspector panel"
        className="hidden h-full w-[304px] xl:w-[336px] shrink-0 border-l border-[#E7EAF0] bg-white lg:block"
      >
        {panelContent}
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 h-full w-full max-w-[360px] border-l border-[#E7EAF0] bg-white shadow-2xl">
            {panelContent}
          </aside>
        </div>
      )}
    </>
  );
}
