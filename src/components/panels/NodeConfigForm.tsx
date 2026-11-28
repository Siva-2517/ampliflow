import { AlertCircle, Check, Eye, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  WorkflowNodeConfig,
} from '../../types/workflow';
import {
  PERSONALIZATION_VARIABLES,
  renderPersonalizedText,
  SAMPLE_PROSPECTS,
} from '../../utils/personalization';
import { NodeIcon } from '../ui/NodeIcon';

interface NodeConfigFormProps {
  node: WorkflowNode;
  onCloseMobile?: () => void;
}

const WEEK_DAYS: ScheduleConfig['days'] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export function NodeConfigForm({ node, onCloseMobile }: NodeConfigFormProps) {
  const updateNodeConfig = useWorkflowStore((s) => s.updateNodeConfig);
  const deleteNode = useWorkflowStore((s) => s.deleteNode);
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);

  const [label, setLabel] = useState(node.data.label);
  const [description, setDescription] = useState(node.data.description);
  const [config, setConfig] = useState<WorkflowNodeConfig>(() =>
    structuredClone(node.data.config)
  );
  const [prospectIndex, setProspectIndex] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setLabel(node.data.label);
    setDescription(node.data.description);
    setConfig(structuredClone(node.data.config));
    setFormError(null);
    setConfirmDelete(false);
  }, [node.id, node.data]);

  const isDirty = useMemo(() => {
    return (
      label !== node.data.label ||
      description !== node.data.description ||
      JSON.stringify(config) !== JSON.stringify(node.data.config)
    );
  }, [label, description, config, node.data]);

  const updateField = <T extends WorkflowNodeConfig>(partial: Partial<T>) => {
    setFormError(null);
    setConfig((prev) => ({ ...(prev as T), ...partial }));
  };

  const insertToken = (fieldKey: 'note' | 'message', token: string) => {
    const current =
      fieldKey === 'note'
        ? (config as SendConnectionRequestConfig).note
        : (config as SendMessageConfig).message;

    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const updated = `${current.slice(0, start)}${token}${current.slice(end)}`;
      updateField({ [fieldKey]: updated } as Partial<WorkflowNodeConfig>);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
    } else {
      updateField({
        [fieldKey]: `${current}${current.endsWith(' ') || !current ? '' : ' '}${token}`,
      } as Partial<WorkflowNodeConfig>);
    }
  };

  const validateDraft = (): string | null => {
    if (!label.trim()) return 'Step name is required.';
    switch (node.data.kind) {
      case 'campaign_start': {
        const c = config as CampaignStartConfig;
        if (!c.dailyEnrollLimit || c.dailyEnrollLimit < 1 || c.dailyEnrollLimit > 200) {
          return 'Daily enrollment limit must be between 1 and 200.';
        }
        break;
      }
      case 'contact_added': {
        const c = config as ContactAddedConfig;
        if (!c.listName.trim()) return 'Contact list name cannot be empty.';
        break;
      }
      case 'send_connection_request': {
        const c = config as SendConnectionRequestConfig;
        if (c.includeNote && !c.note.trim()) {
          return 'Enter a connection note or disable "Include connection note".';
        }
        if (c.includeNote && c.note.length > 300) {
          return `Connection note must be 300 characters or fewer (currently ${c.note.length}).`;
        }
        break;
      }
      case 'send_message': {
        const c = config as SendMessageConfig;
        if (c.channel === 'inmail' && !c.subject.trim()) {
          return 'Subject line is required for InMail messages.';
        }
        if (!c.message.trim()) {
          return 'Message content cannot be empty.';
        }
        break;
      }
      case 'delay': {
        const c = config as DelayConfig;
        if (!c.duration || c.duration <= 0) {
          return 'Delay duration must be greater than 0.';
        }
        break;
      }
      case 'schedule': {
        const c = config as ScheduleConfig;
        if (c.days.length === 0) return 'Select at least one sending day.';
        if (c.startTime >= c.endTime) {
          return 'End time must be later than start time.';
        }
        break;
      }
      case 'if_else':
      case 'condition': {
        const c = config as IfElseConfig | ConditionConfig;
        const needsVal = c.operator !== 'is_true' && c.operator !== 'is_false';
        if (needsVal && !c.value.trim()) {
          return 'Enter a comparison value for this condition.';
        }
        break;
      }
      case 'ab_test': {
        const c = config as AbTestConfig;
        if (c.splitPercentA < 1 || c.splitPercentA > 99) {
          return 'Variant A split must be between 1% and 99%.';
        }
        break;
      }
      default:
        break;
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDraft();
    if (err) {
      setFormError(err);
      return;
    }
    updateNodeConfig(node.id, {
      label: label.trim(),
      description: description.trim(),
      config,
    });
  };

  const handleCancel = () => {
    setLabel(node.data.label);
    setDescription(node.data.description);
    setConfig(structuredClone(node.data.config));
    setFormError(null);
    if (!isDirty) {
      setSelectedNodeId(null);
      onCloseMobile?.();
    }
  };

  const sampleProspect = SAMPLE_PROSPECTS[prospectIndex] ?? SAMPLE_PROSPECTS[0];

  return (
    <form onSubmit={handleSubmit} className="flex h-full flex-col">
      {/* Selected Node Header */}
      <div className="flex items-center gap-2.5 border-b border-[#E7EAF0] px-4 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70">
          <NodeIcon kind={node.data.kind} className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[#171923]">
            {node.data.label}
          </p>
          <p className="text-[11px] capitalize text-[#697386]">
            {node.data.category} step
          </p>
        </div>
      </div>

      {/* Scrollable Form Fields */}
      <div className="panel-scroll flex-1 space-y-4 overflow-y-auto p-4">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Common Metadata */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor="node-label"
              className="mb-1 block text-xs font-medium text-[#171923]"
            >
              Step name
            </label>
            <input
              id="node-label"
              type="text"
              value={label}
              onChange={(e) => {
                setFormError(null);
                setLabel(e.target.value);
              }}
              className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="node-desc"
              className="mb-1 block text-xs font-medium text-[#171923]"
            >
              Internal note
            </label>
            <input
              id="node-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-[#EEF0F5] pt-4">
          {/* CAMPAIGN START */}
          {node.data.kind === 'campaign_start' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="cfg-entry-source"
                  className="mb-1 block text-xs font-medium text-[#171923]"
                >
                  Lead entry source
                </label>
                <select
                  id="cfg-entry-source"
                  value={(config as CampaignStartConfig).entrySource}
                  onChange={(e) =>
                    updateField<CampaignStartConfig>({
                      entrySource: e.target.value as CampaignStartConfig['entrySource'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="sales_navigator">LinkedIn Sales Navigator Search</option>
                  <option value="csv_import">CSV Prospect Upload</option>
                  <option value="hubspot_sync">HubSpot CRM Sync</option>
                  <option value="manual_list">Manual Selection</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cfg-daily-limit"
                  className="mb-1 block text-xs font-medium text-[#171923]"
                >
                  Daily enrollment limit
                </label>
                <input
                  id="cfg-daily-limit"
                  type="number"
                  min={1}
                  max={200}
                  value={(config as CampaignStartConfig).dailyEnrollLimit}
                  onChange={(e) =>
                    updateField<CampaignStartConfig>({
                      dailyEnrollLimit: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#697386]">
                  Recommended: 25–45 new prospects/day for warm accounts.
                </p>
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs font-medium text-[#171923]">
                  Skip contacts already in another sequence
                </span>
                <input
                  type="checkbox"
                  checked={(config as CampaignStartConfig).skipExistingContacts}
                  onChange={(e) =>
                    updateField<CampaignStartConfig>({
                      skipExistingContacts: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* CONTACT ADDED */}
          {node.data.kind === 'contact_added' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Target audience list
                </label>
                <input
                  type="text"
                  value={(config as ContactAddedConfig).listName}
                  onChange={(e) =>
                    updateField<ContactAddedConfig>({ listName: e.target.value })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">Auto-deduplicate LinkedIn URLs</span>
                <input
                  type="checkbox"
                  checked={(config as ContactAddedConfig).autoDeduplicate}
                  onChange={(e) =>
                    updateField<ContactAddedConfig>({ autoDeduplicate: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">Enrich company &amp; role variables</span>
                <input
                  type="checkbox"
                  checked={(config as ContactAddedConfig).enrichProfile}
                  onChange={(e) =>
                    updateField<ContactAddedConfig>({ enrichProfile: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* VISIT PROFILE */}
          {node.data.kind === 'visit_profile' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  LinkedIn profile source
                </label>
                <select
                  value={(config as VisitProfileConfig).profileSource}
                  onChange={(e) =>
                    updateField<VisitProfileConfig>({
                      profileSource: e.target.value as VisitProfileConfig['profileSource'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="linkedin_url">Lead LinkedIn Profile URL</option>
                  <option value="sales_nav_id">Sales Navigator Member ID</option>
                  <option value="campaign_lead">Campaign Enriched Profile</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Pacing delay between visits (seconds)
                </label>
                <input
                  type="number"
                  min={15}
                  max={300}
                  value={(config as VisitProfileConfig).delayBetweenVisitsSec}
                  onChange={(e) =>
                    updateField<VisitProfileConfig>({
                      delayBetweenVisitsSec: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">Simulate natural profile scroll</span>
                <input
                  type="checkbox"
                  checked={(config as VisitProfileConfig).scrollActivity}
                  onChange={(e) =>
                    updateField<VisitProfileConfig>({ scrollActivity: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">Follow prospect if Creator Mode is on</span>
                <input
                  type="checkbox"
                  checked={(config as VisitProfileConfig).followCreator}
                  onChange={(e) =>
                    updateField<VisitProfileConfig>({ followCreator: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* VIEW PROFILE */}
          {node.data.kind === 'view_profile' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Target profile section
                </label>
                <select
                  value={(config as ViewProfileConfig).targetSection}
                  onChange={(e) =>
                    updateField<ViewProfileConfig>({
                      targetSection: e.target.value as ViewProfileConfig['targetSection'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="recent_posts">Recent Posts &amp; Activity</option>
                  <option value="experience">Current Role &amp; Experience</option>
                  <option value="about_section">About Summary</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Dwell duration (seconds)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={(config as ViewProfileConfig).stayDurationSec}
                  onChange={(e) =>
                    updateField<ViewProfileConfig>({
                      stayDurationSec: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">Like most recent post (if &lt; 7d)</span>
                <input
                  type="checkbox"
                  checked={(config as ViewProfileConfig).likeRecentPost}
                  onChange={(e) =>
                    updateField<ViewProfileConfig>({ likeRecentPost: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* SEND CONNECTION REQUEST */}
          {node.data.kind === 'send_connection_request' && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs font-medium text-[#171923]">
                  Include connection note
                </span>
                <input
                  type="checkbox"
                  checked={(config as SendConnectionRequestConfig).includeNote}
                  onChange={(e) =>
                    updateField<SendConnectionRequestConfig>({
                      includeNote: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              {(config as SendConnectionRequestConfig).includeNote && (
                <>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="cfg-invite-note"
                        className="text-xs font-medium text-[#171923]"
                      >
                        Invitation note
                      </label>
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          (config as SendConnectionRequestConfig).note.length > 300
                            ? 'text-rose-600'
                            : (config as SendConnectionRequestConfig).note.length > 260
                              ? 'text-amber-600'
                              : 'text-[#697386]'
                        }`}
                      >
                        {(config as SendConnectionRequestConfig).note.length}/300
                      </span>
                    </div>
                    <textarea
                      id="cfg-invite-note"
                      ref={textareaRef}
                      rows={4}
                      value={(config as SendConnectionRequestConfig).note}
                      onChange={(e) =>
                        updateField<SendConnectionRequestConfig>({
                          note: e.target.value,
                        })
                      }
                      placeholder="Write a concise personalized invite..."
                      className="w-full rounded-lg border border-[#E7EAF0] bg-white p-2.5 text-[12.5px] leading-relaxed text-[#171923] focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {PERSONALIZATION_VARIABLES.map((v) => (
                        <button
                          key={v.token}
                          type="button"
                          onClick={() => insertToken('note', v.token)}
                          className="font-mono-token rounded border border-[#E7EAF0] bg-[#F7F8FA] px-1.5 py-0.5 text-[10.5px] text-[#171923] hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {v.token}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Preview */}
                  <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#171923]">
                        <Eye className="h-3 w-3 text-indigo-600" />
                        Live Preview
                      </span>
                      <select
                        value={prospectIndex}
                        onChange={(e) => setProspectIndex(Number(e.target.value))}
                        aria-label="Select sample prospect"
                        className="rounded border border-[#E7EAF0] bg-white px-1.5 py-0.5 text-[10.5px] text-[#697386]"
                      >
                        {SAMPLE_PROSPECTS.map((p, idx) => (
                          <option key={p.firstName} value={idx}>
                            {p.firstName} ({p.company})
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs leading-relaxed text-[#171923]">
                      {renderPersonalizedText(
                        (config as SendConnectionRequestConfig).note,
                        sampleProspect
                      ) || 'No note text entered.'}
                    </p>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Auto-withdraw pending invite after (days)
                </label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={(config as SendConnectionRequestConfig).withdrawAfterDays}
                  onChange={(e) =>
                    updateField<SendConnectionRequestConfig>({
                      withdrawAfterDays: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* SEND MESSAGE */}
          {node.data.kind === 'send_message' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Delivery channel
                </label>
                <select
                  value={(config as SendMessageConfig).channel}
                  onChange={(e) =>
                    updateField<SendMessageConfig>({
                      channel: e.target.value as SendMessageConfig['channel'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="linkedin_dm">LinkedIn Direct Message</option>
                  <option value="connection_followup">Connection Follow-up</option>
                  <option value="inmail">Open Profile / InMail</option>
                </select>
              </div>

              {(config as SendMessageConfig).channel === 'inmail' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#171923]">
                    InMail subject line
                  </label>
                  <input
                    type="text"
                    value={(config as SendMessageConfig).subject}
                    onChange={(e) =>
                      updateField<SendMessageConfig>({ subject: e.target.value })
                    }
                    placeholder="Quick note for {{firstName}}"
                    className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="cfg-message-body"
                    className="text-xs font-medium text-[#171923]"
                  >
                    Message template
                  </label>
                  <span className="text-[11px] tabular-nums text-[#697386]">
                    {(config as SendMessageConfig).message.length} chars
                  </span>
                </div>
                <textarea
                  id="cfg-message-body"
                  ref={textareaRef}
                  rows={5}
                  value={(config as SendMessageConfig).message}
                  onChange={(e) =>
                    updateField<SendMessageConfig>({ message: e.target.value })
                  }
                  placeholder="Write your personalized LinkedIn message..."
                  className="w-full rounded-lg border border-[#E7EAF0] bg-white p-2.5 text-[12.5px] leading-relaxed text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {PERSONALIZATION_VARIABLES.map((v) => (
                    <button
                      key={v.token}
                      type="button"
                      onClick={() => insertToken('message', v.token)}
                      className="font-mono-token rounded border border-[#E7EAF0] bg-[#F7F8FA] px-1.5 py-0.5 text-[10.5px] text-[#171923] hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {v.token}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#E7EAF0] bg-[#F8F9FB] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#171923]">
                    <Eye className="h-3 w-3 text-indigo-600" />
                    Preview as {sampleProspect.firstName}
                  </span>
                  <select
                    value={prospectIndex}
                    onChange={(e) => setProspectIndex(Number(e.target.value))}
                    aria-label="Select sample prospect"
                    className="rounded border border-[#E7EAF0] bg-white px-1.5 py-0.5 text-[10.5px] text-[#697386]"
                  >
                    {SAMPLE_PROSPECTS.map((p, idx) => (
                      <option key={p.firstName} value={idx}>
                        {p.firstName} ({p.company})
                      </option>
                    ))}
                  </select>
                </div>
                {(config as SendMessageConfig).channel === 'inmail' &&
                  (config as SendMessageConfig).subject && (
                    <p className="mb-1 text-[11px] font-semibold text-[#171923]">
                      Subject:{' '}
                      {renderPersonalizedText(
                        (config as SendMessageConfig).subject,
                        sampleProspect
                      )}
                    </p>
                  )}
                <p className="text-xs leading-relaxed text-[#171923]">
                  {renderPersonalizedText(
                    (config as SendMessageConfig).message,
                    sampleProspect
                  ) || 'No message text entered.'}
                </p>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">
                  Auto-pause sequence if prospect replies
                </span>
                <input
                  type="checkbox"
                  checked={(config as SendMessageConfig).stopOnReply}
                  onChange={(e) =>
                    updateField<SendMessageConfig>({ stopOnReply: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* DELAY */}
          {node.data.kind === 'delay' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="cfg-delay-duration"
                    className="mb-1 block text-xs font-medium text-[#171923]"
                  >
                    Duration
                  </label>
                  <input
                    id="cfg-delay-duration"
                    type="number"
                    min={1}
                    max={365}
                    value={(config as DelayConfig).duration}
                    onChange={(e) =>
                      updateField<DelayConfig>({
                        duration: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cfg-delay-unit"
                    className="mb-1 block text-xs font-medium text-[#171923]"
                  >
                    Unit
                  </label>
                  <select
                    id="cfg-delay-unit"
                    value={(config as DelayConfig).unit}
                    onChange={(e) =>
                      updateField<DelayConfig>({
                        unit: e.target.value as DelayConfig['unit'],
                      })
                    }
                    className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                    <option value="days">Days</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3 py-2">
                <span className="text-xs text-[#171923]">
                  Count business hours only
                </span>
                <input
                  type="checkbox"
                  checked={(config as DelayConfig).businessHoursOnly}
                  onChange={(e) =>
                    updateField<DelayConfig>({
                      businessHoursOnly: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}

          {/* SCHEDULE */}
          {node.data.kind === 'schedule' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#171923]">
                  Active sending days
                </label>
                <div className="flex flex-wrap gap-1">
                  {WEEK_DAYS.map((day) => {
                    const active = (config as ScheduleConfig).days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const currentDays = (config as ScheduleConfig).days;
                          const next = active
                            ? currentDays.filter((d) => d !== day)
                            : [...currentDays, day];
                          updateField<ScheduleConfig>({ days: next });
                        }}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-[#E7EAF0] bg-white text-[#697386] hover:text-[#171923]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#171923]">
                    Start time
                  </label>
                  <input
                    type="time"
                    value={(config as ScheduleConfig).startTime}
                    onChange={(e) =>
                      updateField<ScheduleConfig>({ startTime: e.target.value })
                    }
                    className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2 text-[12.5px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#171923]">
                    End time
                  </label>
                  <input
                    type="time"
                    value={(config as ScheduleConfig).endTime}
                    onChange={(e) =>
                      updateField<ScheduleConfig>({ endTime: e.target.value })
                    }
                    className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2 text-[12.5px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Max actions per hour
                </label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={(config as ScheduleConfig).maxActionsPerHour}
                  onChange={(e) =>
                    updateField<ScheduleConfig>({
                      maxActionsPerHour: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* IF / ELSE */}
          {node.data.kind === 'if_else' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Condition field
                </label>
                <select
                  value={(config as IfElseConfig).field}
                  onChange={(e) =>
                    updateField<IfElseConfig>({
                      field: e.target.value as IfElseConfig['field'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="connection_accepted">Connection Accepted</option>
                  <option value="replied_to_message">Replied to Message</option>
                  <option value="profile_viewed_back">Viewed Profile Back</option>
                  <option value="open_profile">Has LinkedIn Open Profile</option>
                  <option value="company_size">Company Headcount</option>
                  <option value="job_title">Job Title</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Operator
                </label>
                <select
                  value={(config as IfElseConfig).operator}
                  onChange={(e) =>
                    updateField<IfElseConfig>({
                      operator: e.target.value as IfElseConfig['operator'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="is_true">Is True</option>
                  <option value="is_false">Is False</option>
                  <option value="equals">Equals</option>
                  <option value="contains">Contains</option>
                  <option value="greater_than">Greater Than</option>
                </select>
              </div>
              {(config as IfElseConfig).operator !== 'is_true' &&
                (config as IfElseConfig).operator !== 'is_false' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#171923]">
                      Comparison value
                    </label>
                    <input
                      type="text"
                      value={(config as IfElseConfig).value}
                      onChange={(e) =>
                        updateField<IfElseConfig>({ value: e.target.value })
                      }
                      placeholder="e.g. Founder, 50, true"
                      className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Evaluation window (days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={(config as IfElseConfig).evaluationWindowDays}
                  onChange={(e) =>
                    updateField<IfElseConfig>({
                      evaluationWindowDays: Number(e.target.value),
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] tabular-nums text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2">
                  <span className="font-semibold text-emerald-700">Yes path</span>
                  <p className="mt-0.5 text-[11px] text-emerald-800">
                    Condition satisfied
                  </p>
                </div>
                <div className="rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-2.5 py-2">
                  <span className="font-semibold text-[#171923]">No path</span>
                  <p className="mt-0.5 text-[11px] text-[#697386]">
                    Fallback branch
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* CONDITION FILTER */}
          {node.data.kind === 'condition' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Profile attribute
                </label>
                <select
                  value={(config as ConditionConfig).field}
                  onChange={(e) =>
                    updateField<ConditionConfig>({
                      field: e.target.value as ConditionConfig['field'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="is_2nd_degree">Is 2nd-Degree Connection</option>
                  <option value="has_email">Has Verified Work Email</option>
                  <option value="has_recent_post">Posted in Last 30 Days</option>
                  <option value="in_target_geo">Matches Target Geography</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Operator
                </label>
                <select
                  value={(config as ConditionConfig).operator}
                  onChange={(e) =>
                    updateField<ConditionConfig>({
                      operator: e.target.value as ConditionConfig['operator'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="is_true">Is True</option>
                  <option value="is_false">Is False</option>
                  <option value="equals">Equals</option>
                  <option value="contains">Contains</option>
                </select>
              </div>
              {(config as ConditionConfig).operator !== 'is_true' &&
                (config as ConditionConfig).operator !== 'is_false' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#171923]">
                      Comparison value
                    </label>
                    <input
                      type="text"
                      value={(config as ConditionConfig).value}
                      onChange={(e) =>
                        updateField<ConditionConfig>({ value: e.target.value })
                      }
                      className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}
            </div>
          )}

          {/* A/B TEST */}
          {node.data.kind === 'ab_test' && (
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#171923]">Traffic split</span>
                  <span className="font-semibold tabular-nums text-indigo-700">
                    {(config as AbTestConfig).splitPercentA}% A /{' '}
                    {100 - (config as AbTestConfig).splitPercentA}% B
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={(config as AbTestConfig).splitPercentA}
                  onChange={(e) =>
                    updateField<AbTestConfig>({
                      splitPercentA: Number(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Variant A label
                </label>
                <input
                  type="text"
                  value={(config as AbTestConfig).variantALabel}
                  onChange={(e) =>
                    updateField<AbTestConfig>({ variantALabel: e.target.value })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Variant B label
                </label>
                <input
                  type="text"
                  value={(config as AbTestConfig).variantBLabel}
                  onChange={(e) =>
                    updateField<AbTestConfig>({ variantBLabel: e.target.value })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#171923]">
                  Primary optimization metric
                </label>
                <select
                  value={(config as AbTestConfig).winningMetric}
                  onChange={(e) =>
                    updateField<AbTestConfig>({
                      winningMetric: e.target.value as AbTestConfig['winningMetric'],
                    })
                  }
                  className="h-8.5 w-full rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-[13px] text-[#171923] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="reply_rate">Positive Reply Rate</option>
                  <option value="acceptance_rate">Connection Acceptance Rate</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="space-y-2 border-t border-[#E7EAF0] bg-white p-3.5">
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex h-8.5 items-center justify-center rounded-lg border border-[#E7EAF0] bg-white px-3 text-xs font-medium text-[#171923] hover:bg-[#F7F8FA]"
          >
            Cancel
          </button>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-[#697386] transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Node</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5">
            <span className="text-[11.5px] font-medium text-rose-800">
              Remove this step?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  deleteNode(node.id);
                  onCloseMobile?.();
                }}
                className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-medium text-[#171923]"
              >
                Keep
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
