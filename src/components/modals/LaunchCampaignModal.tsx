import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { estimateCampaignDuration } from '../../utils/duration';
import { validateWorkflow } from '../../utils/validation';

export function LaunchCampaignModal() {
  const isOpen = useWorkflowStore((s) => s.isLaunchModalOpen);
  const setLaunchModalOpen = useWorkflowStore((s) => s.setLaunchModalOpen);
  const campaignName = useWorkflowStore((s) => s.campaignName);
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const launchCampaign = useWorkflowStore((s) => s.launchCampaign);
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);

  const [isLaunching, setIsLaunching] = useState(false);

  const validation = useMemo(
    () => validateWorkflow(nodes, edges),
    [nodes, edges]
  );
  const duration = useMemo(
    () => estimateCampaignDuration(nodes, edges),
    [nodes, edges]
  );

  const handleConfirmLaunch = () => {
    if (!validation.isValid) return;
    setIsLaunching(true);
    setTimeout(() => {
      setIsLaunching(false);
      launchCampaign();
    }, 550);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isLaunching && setLaunchModalOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="launch-modal-title"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E7EAF0] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7EAF0] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Rocket className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="launch-modal-title"
                    className="text-sm font-semibold text-[#171923]"
                  >
                    Launch Campaign
                  </h2>
                  <p className="text-xs text-[#697386]">{campaignName}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLaunching}
                onClick={() => setLaunchModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#697386] hover:bg-[#F7F8FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 p-5">
              {/* Summary Grid */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-3">
                  <span className="block text-[11px] text-[#697386]">
                    Workflow Steps
                  </span>
                  <span className="mt-0.5 block text-base font-semibold tabular-nums text-[#171923]">
                    {nodes.length}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-3">
                  <span className="block text-[11px] text-[#697386]">
                    Est. Duration
                  </span>
                  <span className="mt-0.5 block text-base font-semibold tabular-nums text-[#171923]">
                    {duration.label}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-3">
                  <span className="block text-[11px] text-[#697386]">
                    Cloud Safety
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Active
                  </span>
                </div>
              </div>

              {/* Validation Status */}
              {!validation.isValid ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>
                      Fix {validation.errors.length} required issue
                      {validation.errors.length > 1 ? 's' : ''} before launching
                    </span>
                  </div>
                  <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                    {validation.errors.map((err) => (
                      <button
                        key={err.id}
                        type="button"
                        onClick={() => {
                          if (err.nodeId) setSelectedNodeId(err.nodeId);
                          setLaunchModalOpen(false);
                        }}
                        className="block w-full rounded-lg bg-white/90 px-2.5 py-1.5 text-left text-xs text-rose-800 hover:bg-white"
                      >
                        {err.message}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      All required step configurations and triggers passed validation.
                    </span>
                  </div>

                  {validation.warnings.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          {validation.warnings.length} optional warning
                          {validation.warnings.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <ul className="mt-1.5 space-y-1 text-xs text-amber-800">
                        {validation.warnings.map((w) => (
                          <li key={w.id}>• {w.message}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11.5px] leading-relaxed text-[#697386]">
                Frontend prototype simulation: launching marks the campaign active
                locally without connecting to a live LinkedIn account or sending
                real messages.
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3">
              <button
                type="button"
                disabled={isLaunching}
                onClick={() => setLaunchModalOpen(false)}
                className="rounded-lg border border-[#E7EAF0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#171923] hover:bg-[#F7F8FA]"
              >
                Back to Editor
              </button>
              <button
                type="button"
                disabled={!validation.isValid || isLaunching}
                onClick={handleConfirmLaunch}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Rocket className="h-3.5 w-3.5" />
                <span>{isLaunching ? 'Launching…' : 'Confirm & Launch'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
