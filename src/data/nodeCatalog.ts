import type { NodeCatalogItem, NodeCategory } from '../types/workflow';

export const NODE_CATEGORY_META: Array<{
  id: NodeCategory;
  label: string;
}> = [
  { id: 'triggers', label: 'TRIGGERS' },
  { id: 'actions', label: 'LINKEDIN ACTIONS' },
  { id: 'logic', label: 'LOGIC' },
  { id: 'timing', label: 'TIMING' },
];

export const NODE_CATALOG: NodeCatalogItem[] = [
  {
    kind: 'campaign_start',
    category: 'triggers',
    visualGroup: 'trigger',
    label: 'Campaign Start',
    shortDescription: 'Entry trigger when leads are enrolled',
    iconName: 'Play',
    defaultConfig: {
      entrySource: 'sales_navigator',
      dailyEnrollLimit: 40,
      skipExistingContacts: true,
    },
  },
  {
    kind: 'contact_added',
    category: 'triggers',
    visualGroup: 'trigger',
    label: 'Contact Added',
    shortDescription: 'Fires when a prospect enters a list',
    iconName: 'UserPlus',
    defaultConfig: {
      listName: 'SaaS Founders — Seed & Series A',
      autoDeduplicate: true,
      enrichProfile: true,
    },
  },
  {
    kind: 'visit_profile',
    category: 'actions',
    visualGroup: 'action',
    label: 'Visit Profile',
    shortDescription: 'Warm up prospect with a profile visit',
    iconName: 'Eye',
    defaultConfig: {
      profileSource: 'linkedin_url',
      scrollActivity: true,
      followCreator: false,
      delayBetweenVisitsSec: 45,
    },
  },
  {
    kind: 'send_connection_request',
    category: 'actions',
    visualGroup: 'action',
    label: 'Send Connection Request',
    shortDescription: 'Send personalized LinkedIn invite',
    iconName: 'UserCheck',
    defaultConfig: {
      includeNote: true,
      note: 'Hi {{firstName}}, been following {{company}} closely—would love to connect and trade notes on founder-led growth.',
      fallbackWithoutNote: true,
      withdrawAfterDays: 14,
    },
  },
  {
    kind: 'send_message',
    category: 'actions',
    visualGroup: 'action',
    label: 'Send Message',
    shortDescription: 'Deliver a personalized DM or follow-up',
    iconName: 'MessageSquare',
    defaultConfig: {
      channel: 'linkedin_dm',
      subject: '',
      message: 'Thanks for connecting, {{firstName}}! Curious how you are handling outbound LinkedIn workflows at {{company}} right now?',
      stopOnReply: true,
      attachPreviewCard: false,
    },
  },
  {
    kind: 'view_profile',
    category: 'actions',
    visualGroup: 'action',
    label: 'View Profile',
    shortDescription: 'Inspect recent posts to signal intent',
    iconName: 'ScanSearch',
    defaultConfig: {
      targetSection: 'recent_posts',
      likeRecentPost: true,
      stayDurationSec: 25,
    },
  },
  {
    kind: 'if_else',
    category: 'logic',
    visualGroup: 'condition',
    label: 'If / Else',
    shortDescription: 'Split path on prospect behavior',
    iconName: 'GitBranch',
    defaultConfig: {
      field: 'connection_accepted',
      operator: 'is_true',
      value: 'true',
      evaluationWindowDays: 2,
    },
  },
  {
    kind: 'ab_test',
    category: 'logic',
    visualGroup: 'branch',
    label: 'A/B Test',
    shortDescription: 'Split traffic between two variants',
    iconName: 'Split',
    defaultConfig: {
      splitPercentA: 50,
      variantALabel: 'Direct Value Pitch',
      variantBLabel: 'Soft Question Opener',
      winningMetric: 'reply_rate',
    },
  },
  {
    kind: 'condition',
    category: 'logic',
    visualGroup: 'condition',
    label: 'Condition',
    shortDescription: 'Filter prospects by profile attribute',
    iconName: 'Filter',
    defaultConfig: {
      field: 'is_2nd_degree',
      operator: 'is_true',
      value: 'true',
    },
  },
  {
    kind: 'delay',
    category: 'timing',
    visualGroup: 'delay',
    label: 'Delay',
    shortDescription: 'Pause sequence for a natural interval',
    iconName: 'Clock',
    defaultConfig: {
      duration: 2,
      unit: 'days',
      businessHoursOnly: true,
    },
  },
  {
    kind: 'schedule',
    category: 'timing',
    visualGroup: 'delay',
    label: 'Schedule',
    shortDescription: 'Restrict sends to safe working windows',
    iconName: 'CalendarClock',
    defaultConfig: {
      timezone: 'America/New_York',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '09:00',
      endTime: '17:30',
      maxActionsPerHour: 12,
    },
  },
];

export function getCatalogItem(kind: NodeCatalogItem['kind']): NodeCatalogItem {
  const item = NODE_CATALOG.find((entry) => entry.kind === kind);
  if (!item) {
    throw new Error(`Unknown node kind: ${kind}`);
  }
  return item;
}
