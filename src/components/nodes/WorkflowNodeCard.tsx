import { Handle, Position, type NodeProps } from '@xyflow/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Copy, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type {
  AbTestConfig,
  CampaignStartConfig,
  ConditionConfig,
  ContactAddedConfig,
  DelayConfig,
  IfElseConfig,
  ScheduleConfig,
  SendConnectionRequestConfig,
  SendMessageConfig,
  ViewProfileConfig,
  VisitProfileConfig,
  WorkflowNode,
} from '../../types/workflow';
import { validateWorkflow } from '../../utils/validation';
import { NodeIcon } from '../ui/NodeIcon';

function formatConfigSummary(node: WorkflowNode): {
  primary: string;
  secondary?: string;
} {
  const { kind, config } = node.data;
  switch (kind) {
    case 'campaign_start': {
      const c = config as CampaignStartConfig;
      const sourceLabels: Record<CampaignStartConfig['entrySource'], string> = {
        sales_navigator: 'Sales Navigator',
        csv_import: 'CSV Import',
        hubspot_sync: 'HubSpot Sync',
        manual_list: 'Manual List',
      };
      return {
        primary: `Source: ${sourceLabels[c.entrySource]}`,
        secondary: `Cap ${c.dailyEnrollLimit}/day`,
      };
    }
    case 'contact_added': {
      const c = config as ContactAddedConfig;
      return {
        primary: c.listName || 'Unassigned list',
        secondary: c.enrichProfile ? 'Auto-enrich on' : 'Direct enroll',
      };
    }
    case 'visit_profile': {
      const c = config as VisitProfileConfig;
      const sourceMap: Record<VisitProfileConfig['profileSource'], string> = {
        linkedin_url: 'LinkedIn URL',
        sales_nav_id: 'Sales Nav ID',
        campaign_lead: 'Lead Profile',
      };
      return {
        primary: `Via ${sourceMap[c.profileSource]}`,
        secondary: c.scrollActivity ? 'Human scroll enabled' : 'Quick visit',
      };
    }
    case 'send_connection_request': {
      const c = config as SendConnectionRequestConfig;
      if (!c.includeNote) {
        return {
          primary: 'Blank invite (no note)',
          secondary: `Auto-withdraw ${c.withdrawAfterDays}d`,
        };
      }
      const trimmed = c.note.trim();
      return {
        primary: trimmed ? `"${trimmed}"` : 'Note required',
        secondary: `${c.note.length}/300 chars`,
      };
    }
    case 'send_message': {
      const c = config as SendMessageConfig;
      const trimmed = c.message.trim();
      const channelLabel =
        c.channel === 'inmail'
          ? 'InMail'
          : c.channel === 'connection_followup'
            ? 'Follow-up'
            : 'LinkedIn DM';
      return {
        primary: trimmed ? `"${trimmed}"` : 'Message body required',
        secondary: `${channelLabel}${c.stopOnReply ? ' · Stops on reply' : ''}`,
      };
    }
    case 'view_profile': {
      const c = config as ViewProfileConfig;
      return {
        primary:
          c.targetSection === 'recent_posts'
            ? 'Focus: Recent posts'
            : c.targetSection === 'experience'
              ? 'Focus: Experience'
              : 'Focus: About section',
        secondary: c.likeRecentPost ? 'Auto-like latest post' : `${c.stayDurationSec}s view`,
      };
    }
    case 'if_else': {
      const c = config as IfElseConfig;
      const fieldMap: Record<IfElseConfig['field'], string> = {
        connection_accepted: 'Connection Accepted',
        replied_to_message: 'Replied to Message',
        profile_viewed_back: 'Viewed Profile Back',
        open_profile: 'Has Open Profile',
        company_size: 'Company Size',
        job_title: 'Job Title',
      };
      const opMap: Record<IfElseConfig['operator'], string> = {
        is_true: 'is true',
        is_false: 'is false',
        equals: `= ${c.value || '?'}`,
        contains: `contains "${c.value || '?'}"`,
        greater_than: `> ${c.value || '?'}`,
      };
      return {
        primary: `${fieldMap[c.field]} ${opMap[c.operator]}`,
        secondary: `Check window: ${c.evaluationWindowDays}d`,
      };
    }
    case 'condition': {
      const c = config as ConditionConfig;
      const fieldMap: Record<ConditionConfig['field'], string> = {
        has_email: 'Verified Email',
        is_2nd_degree: '2nd Degree',
        has_recent_post: 'Posted Recently',
        in_target_geo: 'Target Region',
      };
      return {
        primary: `${fieldMap[c.field]} · ${c.operator.replace('_', ' ')}`,
      };
    }
    case 'ab_test': {
      const c = config as AbTestConfig;
      return {
        primary: `Split ${c.splitPercentA}% / ${100 - c.splitPercentA}%`,
        secondary: `Goal: ${c.winningMetric === 'reply_rate' ? 'Reply rate' : 'Accept rate'}`,
      };
    }
    case 'delay': {
      const c = config as DelayConfig;
      const unitLabel =
        c.duration === 1 ? c.unit.slice(0, -1) : c.unit;
      return {
        primary: `Wait ${c.duration} ${unitLabel}`,
        secondary: c.businessHoursOnly ? 'Business hours' : '24/7 cloud',
      };
    }
    case 'schedule': {
      const c = config as ScheduleConfig;
      return {
        primary: `${c.startTime}–${c.endTime} (${c.days.length}d/wk)`,
        secondary: `Max ${c.maxActionsPerHour}/hr`,
      };
    }
  }
}

export function WorkflowNodeCard({ id, data, selected }: NodeProps<WorkflowNode>) {
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const duplicateNode = useWorkflowStore((s) => s.duplicateNode);
  const deleteNode = useWorkflowStore((s) => s.deleteNode);
  const addNodeFromCatalog = useWorkflowStore((s) => s.addNodeFromCatalog);
  const activeTestNodeId = useWorkflowStore((s) => s.activeTestNodeId);

  const validation = useMemo(
    () => validateWorkflow(nodes, edges),
    [nodes, edges]
  );

  const nodeIssues = validation.issuesByNode[id] ?? [];
  const hasError = nodeIssues.some((i) => i.severity === 'error');
  const hasWarning = nodeIssues.some((i) => i.severity === 'warning');
  const isTestingActive = activeTestNodeId === id;

  const nodeObj = useMemo(
    () => nodes.find((n) => n.id === id),
    [nodes, id]
  );
  const summary = nodeObj
    ? formatConfigSummary(nodeObj)
    : { primary: data.description };

  const isTrigger = data.visualGroup === 'trigger';
  const isDelay = data.visualGroup === 'delay';
  const isCondition = data.visualGroup === 'condition';
  const isBranch = data.visualGroup === 'branch';
  const hasSplitHandles = isCondition || isBranch;

  const hasOutgoing = useMemo(
    () => edges.some((e) => e.source === id),
    [edges, id]
  );

  const handleQuickAddNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!nodeObj) return;
    const verticalOffset = data.visualGroup === 'delay' ? 135 : 250;
    addNodeFromCatalog(
      'send_message',
      {
        x: nodeObj.position.x + (data.visualGroup === 'delay' ? -10 : 0),
        y: nodeObj.position.y + verticalOffset,
      },
      { connectFromNodeId: id }
    );
  };

  // Distinct visual styling per node role
  const containerBorder = isTestingActive
    ? 'border-indigo-500 ring-4 ring-indigo-500/20 shadow-md'
    : selected
      ? 'border-indigo-600 ring-2 ring-indigo-600/15 shadow-md'
      : hasError
        ? 'border-rose-300 shadow-xs hover:border-rose-400'
        : hasWarning
          ? 'border-amber-300 shadow-xs hover:border-amber-400'
          : 'border-[#E7EAF0] shadow-xs hover:border-[#CFD6E3] hover:shadow-sm';

  const statusBadge = hasError ? (
    <span
      title={nodeIssues[0]?.message}
      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700"
    >
      <AlertCircle className="h-3 w-3" />
      Fix
    </span>
  ) : hasWarning ? (
    <span
      title={nodeIssues[0]?.message}
      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
    >
      <AlertTriangle className="h-3 w-3" />
      Warn
    </span>
  ) : (
    <span
      title="Configured"
      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-emerald-600"
    >
      <CheckCircle2 className="h-3.5 w-3.5" />
    </span>
  );

  // Compact Timing Silhouette (Delay / Schedule)
  if (isDelay) {
    return (
      <div
        className={`group relative w-[256px] rounded-full border bg-white px-3.5 py-2.5 transition-all duration-150 ${containerBorder}`}
      >
        <Handle
          type="target"
          position={Position.Top}
          aria-label={`Connect into ${data.label}`}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-amber-500"
        />

        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
            <NodeIcon kind={data.kind} className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-[13px] font-semibold text-[#171923]">
                {data.label}
              </span>
              {statusBadge}
            </div>
            <p className="truncate text-[11px] text-[#697386]">
              {summary.primary}
              {summary.secondary ? ` · ${summary.secondary}` : ''}
            </p>
          </div>
        </div>

        {/* Hover quick actions */}
        <div className="pointer-events-none absolute -top-3 right-3 flex items-center gap-1 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              duplicateNode(id);
            }}
            title="Duplicate node"
            aria-label={`Duplicate ${data.label}`}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E7EAF0] bg-white text-[#697386] shadow-xs hover:text-[#171923]"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              deleteNode(id);
            }}
            title="Delete node"
            aria-label={`Delete ${data.label}`}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E7EAF0] bg-white text-[#697386] shadow-xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>

        <Handle
          type="source"
          position={Position.Bottom}
          aria-label={`Connect from ${data.label}`}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-amber-500"
        />

        {!hasOutgoing && (
          <button
            type="button"
            onClick={handleQuickAddNext}
            title="Add next step"
            aria-label="Add next step"
            className="absolute -bottom-6 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border border-[#E7EAF0] bg-white text-[#697386] opacity-0 shadow-xs transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 group-hover:opacity-100"
          >
            <Plus className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  }

  // Trigger, Action, Condition, and Branch Silhouettes
  const roleHeaderStyle = isTrigger
    ? 'bg-emerald-50/70 border-b border-emerald-100/80'
    : hasSplitHandles
      ? 'bg-violet-50/60 border-b border-violet-100/80'
      : 'bg-[#F9FAFC] border-b border-[#EEF0F5]';

  const iconWellStyle = isTrigger
    ? 'bg-emerald-600 text-white'
    : hasSplitHandles
      ? 'bg-violet-600 text-white'
      : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70';

  const roleTag = isTrigger
    ? 'Trigger'
    : isBranch
      ? 'Split Test'
      : isCondition
        ? 'Condition'
        : 'LinkedIn Action';

  return (
    <div
      className={`group relative w-[276px] rounded-xl border bg-white transition-all duration-150 ${containerBorder}`}
    >
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Top}
          aria-label={`Connect into ${data.label}`}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-indigo-500"
        />
      )}

      {/* Hover Quick Toolbar */}
      <div className="pointer-events-none absolute -top-3 right-2.5 z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            duplicateNode(id);
          }}
          title="Duplicate node"
          aria-label={`Duplicate ${data.label}`}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E7EAF0] bg-white text-[#697386] shadow-xs hover:text-[#171923]"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            deleteNode(id);
          }}
          title="Delete node"
          aria-label={`Delete ${data.label}`}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E7EAF0] bg-white text-[#697386] shadow-xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {/* Node Header */}
      <div
        className={`flex items-center justify-between rounded-t-[11px] px-3 py-2 ${roleHeaderStyle}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${iconWellStyle}`}
          >
            <NodeIcon kind={data.kind} className="h-3.5 w-3.5" />
          </div>
          <span className="truncate text-[11px] font-medium text-[#697386]">
            {roleTag}
          </span>
        </div>
        {statusBadge}
      </div>

      {/* Node Body */}
      <div className="px-3.5 py-2.5">
        <h3 className="truncate text-[13.5px] font-semibold leading-snug text-[#171923]">
          {data.label}
        </h3>
        <p className="mt-0.5 truncate text-[11.5px] text-[#697386]">
          {data.description}
        </p>

        {/* Configuration Summary Box */}
        <div className="mt-2.5 rounded-lg border border-[#EEF0F5] bg-[#F8F9FB] px-2.5 py-1.5">
          <p className="line-clamp-2 text-[11.5px] leading-relaxed text-[#171923]">
            {summary.primary}
          </p>
          {summary.secondary && (
            <p className="mt-0.5 text-[10.5px] font-medium text-[#697386]">
              {summary.secondary}
            </p>
          )}
        </div>
      </div>

      {/* Handles */}
      {hasSplitHandles ? (
        <div className="relative flex items-center justify-between border-t border-[#EEF0F5] px-6 py-1.5 text-[11px] font-medium">
          <span className={isCondition ? 'text-emerald-700' : 'text-indigo-700'}>
            {isCondition ? 'Yes' : 'Variant A'}
          </span>
          <span className={isCondition ? 'text-[#697386]' : 'text-violet-700'}>
            {isCondition ? 'No' : 'Variant B'}
          </span>

          <Handle
            type="source"
            id={isCondition ? 'yes' : 'a'}
            position={Position.Bottom}
            aria-label={isCondition ? `${data.label} Yes branch` : `${data.label} Variant A branch`}
            style={{ left: '26%' }}
            className={`!h-2.5 !w-2.5 !border-2 !border-white ${
              isCondition ? '!bg-emerald-500' : '!bg-indigo-500'
            }`}
          />
          <Handle
            type="source"
            id={isCondition ? 'no' : 'b'}
            position={Position.Bottom}
            aria-label={isCondition ? `${data.label} No branch` : `${data.label} Variant B branch`}
            style={{ left: '74%' }}
            className={`!h-2.5 !w-2.5 !border-2 !border-white ${
              isCondition ? '!bg-slate-400' : '!bg-violet-500'
            }`}
          />
        </div>
      ) : (
        <>
          <Handle
            type="source"
            position={Position.Bottom}
            aria-label={`Connect from ${data.label}`}
            className={`!h-2.5 !w-2.5 !border-2 !border-white ${
              isTrigger ? '!bg-emerald-500' : '!bg-indigo-500'
            }`}
          />
          {!hasOutgoing && (
            <button
              type="button"
              onClick={handleQuickAddNext}
              title="Add next step"
              aria-label="Add next step"
              className="absolute -bottom-6 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border border-[#E7EAF0] bg-white text-[#697386] opacity-0 shadow-xs transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 group-hover:opacity-100"
            >
              <Plus className="h-3 w-3" />
            </button>
          )}
        </>
      )}
    </div>
  );
}
