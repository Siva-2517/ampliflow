import { AnimatePresence, motion } from 'framer-motion';
import { GitBranch, Sparkles, User, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type {
  DelayConfig,
  SendConnectionRequestConfig,
  SendMessageConfig,
  WorkflowNode,
} from '../../types/workflow';
import {
  renderPersonalizedText,
  SAMPLE_PROSPECTS,
} from '../../utils/personalization';
import { NodeIcon } from '../ui/NodeIcon';

export function PreviewModal() {
  const isOpen = useWorkflowStore((s) => s.isPreviewOpen);
  const setPreviewOpen = useWorkflowStore((s) => s.setPreviewOpen);
  const campaignName = useWorkflowStore((s) => s.campaignName);
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);

  const [prospectIdx, setProspectIdx] = useState(0);
  const [branchChoice, setBranchChoice] = useState<'yes' | 'no'>('yes');

  const prospect = SAMPLE_PROSPECTS[prospectIdx] ?? SAMPLE_PROSPECTS[0];

  const sequenceSteps = useMemo(() => {
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const trigger = nodes.find((n) => n.data.category === 'triggers') ?? nodes[0];
    if (!trigger) return [];

    const steps: WorkflowNode[] = [];
    const seen = new Set<string>();
    let current: WorkflowNode | undefined = trigger;

    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      steps.push(current);

      const outgoing = edges.filter((e) => e.source === current?.id);
      if (outgoing.length === 0) break;

      let nextEdge = outgoing[0];
      if (
        current.data.visualGroup === 'condition' ||
        current.data.visualGroup === 'branch'
      ) {
        const preferredHandle =
          current.data.visualGroup === 'condition'
            ? branchChoice
            : branchChoice === 'yes'
              ? 'a'
              : 'b';
        nextEdge =
          outgoing.find((e) => e.sourceHandle === preferredHandle) ?? outgoing[0];
      }

      current = nodeMap.get(nextEdge.target);
    }

    return steps;
  }, [nodes, edges, branchChoice]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-modal-title"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E7EAF0] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7EAF0] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="preview-modal-title"
                    className="text-sm font-semibold text-[#171923]"
                  >
                    Campaign Journey Preview
                  </h2>
                  <p className="text-xs text-[#697386]">{campaignName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Simulator Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-[#697386]" />
                <span className="text-xs font-medium text-[#697386]">
                  Prospect:
                </span>
                <select
                  value={prospectIdx}
                  onChange={(e) => setProspectIdx(Number(e.target.value))}
                  className="rounded-lg border border-[#E7EAF0] bg-white px-2.5 py-1 text-xs font-medium text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  {SAMPLE_PROSPECTS.map((p, idx) => (
                    <option key={p.firstName} value={idx}>
                      {p.firstName} {p.lastName} · {p.role} at {p.company}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white p-0.5 text-xs">
                <span className="inline-flex items-center gap-1 px-2 text-[#697386]">
                  <GitBranch className="h-3 w-3" />
                  Branch:
                </span>
                <button
                  type="button"
                  onClick={() => setBranchChoice('yes')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    branchChoice === 'yes'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-[#697386] hover:text-[#171923]'
                  }`}
                >
                  Yes / Var A
                </button>
                <button
                  type="button"
                  onClick={() => setBranchChoice('no')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    branchChoice === 'no'
                      ? 'bg-slate-100 text-[#171923]'
                      : 'text-[#697386] hover:text-[#171923]'
                  }`}
                >
                  No / Var B
                </button>
              </div>
            </div>

            {/* Step-by-step Timeline */}
            <div className="panel-scroll flex-1 space-y-3 overflow-y-auto p-5">
              {sequenceSteps.map((step, index) => {
                let detail = step.data.description;
                if (step.data.kind === 'send_connection_request') {
                  const cfg = step.data.config as SendConnectionRequestConfig;
                  detail = cfg.includeNote
                    ? renderPersonalizedText(cfg.note, prospect)
                    : 'Blank connection request (no note attached)';
                } else if (step.data.kind === 'send_message') {
                  const cfg = step.data.config as SendMessageConfig;
                  detail = renderPersonalizedText(cfg.message, prospect);
                } else if (step.data.kind === 'delay') {
                  const cfg = step.data.config as DelayConfig;
                  const unitLabel =
                    cfg.duration === 1 ? cfg.unit.slice(0, -1) : cfg.unit;
                  detail = `Wait ${cfg.duration} ${unitLabel}${
                    cfg.businessHoursOnly ? ' (business hours only)' : ''
                  }`;
                }

                return (
                  <div key={step.id} className="relative flex gap-3">
                    {index < sequenceSteps.length - 1 && (
                      <div className="absolute left-4 top-8 h-[calc(100%-0.5rem)] w-px bg-[#E7EAF0]" />
                    )}
                    <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E7EAF0] bg-white text-indigo-600 shadow-xs">
                      <NodeIcon kind={step.data.kind} className="h-4 w-4" />
                    </div>
                    <div className="flex-1 rounded-xl border border-[#E7EAF0] bg-[#FAFBFD] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#171923]">
                          {index + 1}. {step.data.label}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium capitalize text-[#697386] ring-1 ring-[#E7EAF0]">
                          {step.data.category}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                        {detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#E7EAF0] bg-white px-5 py-3">
              <p className="text-[11.5px] text-[#697386]">
                Simulated journey preview · No LinkedIn requests are dispatched.
              </p>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg bg-[#171923] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
