import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  GitBranch,
  Layers,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { estimateCampaignDuration } from '../../utils/duration';
import { validateWorkflow } from '../../utils/validation';

export function BottomStatusBar() {
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const focusNode = useWorkflowStore((s) => s.focusNode);
  const [issuesOpen, setIssuesOpen] = useState(false);

  const stats = useMemo(() => {
    const totalNodes = nodes.length;
    const totalActions = nodes.filter(
      (n) => n.data.category === 'actions'
    ).length;
    const totalConditions = nodes.filter(
      (n) => n.data.category === 'logic'
    ).length;
    const duration = estimateCampaignDuration(nodes, edges);
    const validation = validateWorkflow(nodes, edges);

    return {
      totalNodes,
      totalActions,
      totalConditions,
      duration,
      validation,
    };
  }, [nodes, edges]);

  const { errors, warnings, isValid } = stats.validation;
  const totalIssues = errors.length + warnings.length;

  return (
    <footer className="relative flex h-10 shrink-0 items-center justify-between gap-3 border-t border-[#E7EAF0] bg-white px-4 text-[12px] text-[#697386]">
      {/* Left: Metrics */}
      <div className="flex min-w-0 items-center gap-3 overflow-hidden lg:gap-4">
        <div className="flex shrink-0 items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-[#9AA2B1]" />
          <span className="font-medium tabular-nums text-[#171923]">
            {stats.totalNodes}
          </span>
          <span>nodes</span>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
          <Zap className="h-3.5 w-3.5 text-indigo-500" />
          <span className="font-medium tabular-nums text-[#171923]">
            {stats.totalActions}
          </span>
          <span>actions</span>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
          <GitBranch className="h-3.5 w-3.5 text-violet-500" />
          <span className="font-medium tabular-nums text-[#171923]">
            {stats.totalConditions}
          </span>
          <span>conditions</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-amber-500" />
          <span className="hidden md:inline">Est. duration:</span>
          <span className="font-medium tabular-nums text-[#171923]">
            {stats.duration.label}
          </span>
        </div>
      </div>

      {/* Right: Validation Status */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setIssuesOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition-colors ${
            !isValid
              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/70'
              : warnings.length > 0
                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100/70'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
          }`}
        >
          {!isValid ? (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              <span>
                {errors.length} error{errors.length === 1 ? '' : 's'}
                {warnings.length > 0 ? `, ${warnings.length} warning` : ''}
              </span>
            </>
          ) : warnings.length > 0 ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>
                {warnings.length} warning{warnings.length === 1 ? '' : 's'}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Ready to launch</span>
            </>
          )}
        </button>

        {issuesOpen && totalIssues > 0 && (
          <div className="panel-scroll absolute bottom-9 right-0 z-40 max-h-64 w-80 overflow-y-auto rounded-xl border border-[#E7EAF0] bg-white p-2 shadow-xl shadow-slate-900/10">
            <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#697386]">
                Workflow Checks
              </span>
              <button
                type="button"
                onClick={() => setIssuesOpen(false)}
                className="text-[11px] text-[#697386] hover:text-[#171923]"
              >
                Close
              </button>
            </div>
            <div className="space-y-1">
              {[...errors, ...warnings].map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => {
                    if (issue.nodeId) focusNode(issue.nodeId);
                    setIssuesOpen(false);
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#F7F8FA]"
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
          </div>
        )}
      </div>
    </footer>
  );
}
