import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { validateWorkflow } from '../../utils/validation';

interface ContextualHelpPanelProps {
  onCloseMobile?: () => void;
}

export function ContextualHelpPanel({ onCloseMobile }: ContextualHelpPanelProps) {
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);
  const setPreviewOpen = useWorkflowStore((s) => s.setPreviewOpen);

  const validation = useMemo(
    () => validateWorkflow(nodes, edges),
    [nodes, edges]
  );

  const actionNodesCount = nodes.filter(
    (n) => n.data.category === 'actions'
  ).length;

  return (
    <div className="panel-scroll flex-1 space-y-5 overflow-y-auto p-4">
      {/* Empty selection prompt */}
      <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <MousePointerClick className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[#171923]">
              Select a step to configure
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#697386]">
              Click any node on the canvas to edit message copy, personalization
              variables, delays, or branch conditions.
            </p>
          </div>
        </div>
      </div>

      {/* Validation Checklist */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-[#171923]">
            Workflow Health
          </h4>
          <span
            className={`text-[11px] font-medium ${
              validation.isValid
                ? validation.warnings.length > 0
                  ? 'text-amber-700'
                  : 'text-emerald-700'
                : 'text-rose-700'
            }`}
          >
            {validation.isValid
              ? validation.warnings.length > 0
                ? `${validation.warnings.length} warning`
                : 'All checks passed'
              : `${validation.errors.length} issue${validation.errors.length > 1 ? 's' : ''}`}
          </span>
        </div>

        {validation.errors.length === 0 && validation.warnings.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Every step and branch connection looks ready.</span>
          </div>
        ) : (
          <div className="space-y-1.5">
            {[...validation.errors, ...validation.warnings].map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => {
                  if (issue.nodeId) {
                    setSelectedNodeId(issue.nodeId);
                    onCloseMobile?.();
                  }
                }}
                className="flex w-full items-start gap-2 rounded-lg border border-[#E7EAF0] bg-white px-3 py-2 text-left transition-colors hover:border-indigo-300 hover:bg-[#FAFBFD]"
              >
                {issue.severity === 'error' ? (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                )}
                <span className="text-xs leading-snug text-[#171923]">
                  {issue.message}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ampliflow Cloud Safety */}
      <div className="rounded-xl border border-[#E7EAF0] bg-white p-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h4 className="text-[12.5px] font-semibold text-[#171923]">
            Cloud Safety &amp; Pacing
          </h4>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#697386]">
          Ampliflow executes steps from dedicated cloud sessions with randomized
          human delays across {actionNodesCount} LinkedIn action
          {actionNodesCount === 1 ? '' : 's'}.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-[#F7F8FA] px-2.5 py-2">
            <span className="block text-[10.5px] text-[#697386]">
              Invite Cap
            </span>
            <span className="font-semibold tabular-nums text-[#171923]">
              35 / day
            </span>
          </div>
          <div className="rounded-lg bg-[#F7F8FA] px-2.5 py-2">
            <span className="block text-[10.5px] text-[#697386]">
              Health Score
            </span>
            <span className="font-semibold text-emerald-700">98% Safe</span>
          </div>
        </div>
      </div>

      {/* Quick Preview CTA */}
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E7EAF0] bg-white px-3 py-2 text-xs font-medium text-[#171923] transition-colors hover:bg-[#F7F8FA]"
      >
        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
        <span>Preview Prospect Journey</span>
      </button>

      {/* Keyboard Shortcuts */}
      <div className="border-t border-[#E7EAF0] pt-4">
        <h4 className="mb-2 text-[12px] font-semibold text-[#171923]">
          Canvas Shortcuts
        </h4>
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-[#697386]">Undo / Redo</dt>
            <dd className="font-mono-token rounded border border-[#E7EAF0] bg-[#F7F8FA] px-1.5 py-0.5 text-[11px] text-[#171923]">
              Ctrl+Z / Ctrl+Y
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#697386]">Duplicate selected</dt>
            <dd className="font-mono-token rounded border border-[#E7EAF0] bg-[#F7F8FA] px-1.5 py-0.5 text-[11px] text-[#171923]">
              Ctrl+D
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#697386]">Delete node or edge</dt>
            <dd className="font-mono-token rounded border border-[#E7EAF0] bg-[#F7F8FA] px-1.5 py-0.5 text-[11px] text-[#171923]">
              Backspace
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
