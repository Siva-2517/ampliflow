import type { Edge, Node } from '@xyflow/react';

export type NodeCategory = 'triggers' | 'actions' | 'logic' | 'timing';

export type WorkflowNodeKind =
  | 'campaign_start'
  | 'contact_added'
  | 'visit_profile'
  | 'send_connection_request'
  | 'send_message'
  | 'view_profile'
  | 'if_else'
  | 'ab_test'
  | 'condition'
  | 'delay'
  | 'schedule';

export type VisualGroup = 'trigger' | 'action' | 'condition' | 'branch' | 'delay';

export interface CampaignStartConfig {
  entrySource: 'csv_import' | 'sales_navigator' | 'hubspot_sync' | 'manual_list';
  dailyEnrollLimit: number;
  skipExistingContacts: boolean;
}

export interface ContactAddedConfig {
  listName: string;
  autoDeduplicate: boolean;
  enrichProfile: boolean;
}

export interface VisitProfileConfig {
  profileSource: 'linkedin_url' | 'sales_nav_id' | 'campaign_lead';
  scrollActivity: boolean;
  followCreator: boolean;
  delayBetweenVisitsSec: number;
}

export interface SendConnectionRequestConfig {
  includeNote: boolean;
  note: string;
  fallbackWithoutNote: boolean;
  withdrawAfterDays: number;
}

export interface SendMessageConfig {
  channel: 'linkedin_dm' | 'inmail' | 'connection_followup';
  subject: string;
  message: string;
  stopOnReply: boolean;
  attachPreviewCard: boolean;
}

export interface ViewProfileConfig {
  targetSection: 'recent_posts' | 'experience' | 'about_section';
  likeRecentPost: boolean;
  stayDurationSec: number;
}

export interface IfElseConfig {
  field:
    | 'connection_accepted'
    | 'replied_to_message'
    | 'profile_viewed_back'
    | 'open_profile'
    | 'company_size'
    | 'job_title';
  operator: 'is_true' | 'is_false' | 'equals' | 'contains' | 'greater_than';
  value: string;
  evaluationWindowDays: number;
}

export interface AbTestConfig {
  splitPercentA: number;
  variantALabel: string;
  variantBLabel: string;
  winningMetric: 'reply_rate' | 'acceptance_rate';
}

export interface ConditionConfig {
  field: 'has_email' | 'is_2nd_degree' | 'has_recent_post' | 'in_target_geo';
  operator: 'is_true' | 'is_false' | 'equals' | 'contains';
  value: string;
}

export interface DelayConfig {
  duration: number;
  unit: 'minutes' | 'hours' | 'days';
  businessHoursOnly: boolean;
}

export interface ScheduleConfig {
  timezone: string;
  days: Array<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'>;
  startTime: string;
  endTime: string;
  maxActionsPerHour: number;
}

export type WorkflowNodeConfig =
  | CampaignStartConfig
  | ContactAddedConfig
  | VisitProfileConfig
  | SendConnectionRequestConfig
  | SendMessageConfig
  | ViewProfileConfig
  | IfElseConfig
  | AbTestConfig
  | ConditionConfig
  | DelayConfig
  | ScheduleConfig;

export interface WorkflowNodeData extends Record<string, unknown> {
  kind: WorkflowNodeKind;
  category: NodeCategory;
  visualGroup: VisualGroup;
  label: string;
  description: string;
  config: WorkflowNodeConfig;
}

export type WorkflowNode = Node<WorkflowNodeData, 'workflowNode'>;

export interface WorkflowEdgeData extends Record<string, unknown> {
  branchLabel?: string;
  branchType?: 'yes' | 'no' | 'a' | 'b';
}

export type WorkflowEdge = Edge<WorkflowEdgeData>;

export interface ValidationIssue {
  id: string;
  nodeId?: string;
  severity: 'error' | 'warning';
  message: string;
  field?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  issuesByNode: Record<string, ValidationIssue[]>;
}

export interface NodeCatalogItem {
  kind: WorkflowNodeKind;
  category: NodeCategory;
  visualGroup: VisualGroup;
  label: string;
  shortDescription: string;
  iconName: string;
  defaultConfig: WorkflowNodeConfig;
}

export type AppNavSection =
  | 'dashboard'
  | 'campaigns'
  | 'contacts'
  | 'analytics'
  | 'integrations'
  | 'settings';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
