import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import { X } from 'lucide-react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type { WorkflowEdge as WorkflowEdgeType } from '../../types/workflow';

export function WorkflowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  animated,
}: EdgeProps<WorkflowEdgeType>) {
  const deleteEdge = useWorkflowStore((s) => s.deleteEdge);

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 14,
  });

  const branchType = data?.branchType;
  const strokeColor = selected
    ? '#4F46E5'
    : branchType === 'yes'
      ? '#10B981'
      : branchType === 'no'
        ? '#94A3B8'
        : branchType === 'a'
          ? '#6366F1'
          : branchType === 'b'
            ? '#8B5CF6'
            : '#CBD5E1';

  const badgeClass =
    branchType === 'yes'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : branchType === 'no'
        ? 'border-slate-200 bg-slate-50 text-slate-600'
        : branchType === 'a'
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
          : branchType === 'b'
            ? 'border-violet-200 bg-violet-50 text-violet-700'
            : 'border-[#E7EAF0] bg-white text-[#697386]';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 2.25 : 1.75,
          strokeDasharray: animated ? '5 4' : undefined,
        }}
      />
      {(data?.branchLabel || selected) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan flex items-center gap-1"
          >
            {data?.branchLabel && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium shadow-xs ${badgeClass}`}
              >
                {data.branchLabel}
              </span>
            )}
            {selected && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteEdge(id);
                }}
                title="Remove connection"
                aria-label="Remove connection"
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[#E7EAF0] bg-white text-[#697386] shadow-xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
