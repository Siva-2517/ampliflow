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
  ValidationIssue,
  ValidationResult,
  VisitProfileConfig,
  WorkflowEdge,
  WorkflowNode,
} from '../types/workflow';

export function validateWorkflow(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const issuesByNode: Record<string, ValidationIssue[]> = {};

  const pushIssue = (issue: ValidationIssue) => {
    if (issue.severity === 'error') {
      errors.push(issue);
    } else {
      warnings.push(issue);
    }
    if (issue.nodeId) {
      if (!issuesByNode[issue.nodeId]) {
        issuesByNode[issue.nodeId] = [];
      }
      issuesByNode[issue.nodeId].push(issue);
    }
  };

  if (nodes.length === 0) {
    pushIssue({
      id: 'empty-workflow',
      severity: 'error',
      message: 'Workflow cannot be empty. Add a Campaign Start trigger.',
    });
    return { isValid: false, errors, warnings, issuesByNode };
  }

  const triggerNodes = nodes.filter((n) => n.data.category === 'triggers');
  if (triggerNodes.length === 0) {
    pushIssue({
      id: 'missing-start',
      severity: 'error',
      message: 'Workflow must include at least one trigger node (Campaign Start or Contact Added).',
    });
  }

  const incomingCount = new Map<string, number>();
  const outgoingEdgesByNode = new Map<string, WorkflowEdge[]>();

  for (const node of nodes) {
    incomingCount.set(node.id, 0);
    outgoingEdgesByNode.set(node.id, []);
  }

  for (const edge of edges) {
    if (incomingCount.has(edge.target)) {
      incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
    }
    const list = outgoingEdgesByNode.get(edge.source);
    if (list) {
      list.push(edge);
    }
  }

  for (const node of nodes) {
    const { kind, label, config, category } = node.data;
    const outgoing = outgoingEdgesByNode.get(node.id) ?? [];
    const incoming = incomingCount.get(node.id) ?? 0;

    if (!label.trim()) {
      pushIssue({
        id: `${node.id}-empty-label`,
        nodeId: node.id,
        severity: 'error',
        field: 'label',
        message: 'Node name cannot be empty.',
      });
    }

    // Graph connectivity checks
    if (category === 'triggers') {
      if (outgoing.length === 0) {
        pushIssue({
          id: `${node.id}-trigger-no-out`,
          nodeId: node.id,
          severity: 'warning',
          message: `"${label}" is not connected to any downstream step.`,
        });
      }
    } else if (incoming === 0) {
      pushIssue({
        id: `${node.id}-disconnected`,
        nodeId: node.id,
        severity: 'warning',
        message: `"${label}" has no incoming connection and will never execute.`,
      });
    }

    // Node-specific configuration checks
    switch (kind) {
      case 'campaign_start': {
        const c = config as CampaignStartConfig;
        if (!c.dailyEnrollLimit || c.dailyEnrollLimit < 1 || c.dailyEnrollLimit > 200) {
          pushIssue({
            id: `${node.id}-enroll-limit`,
            nodeId: node.id,
            severity: 'error',
            field: 'dailyEnrollLimit',
            message: 'Daily enrollment limit must be between 1 and 200.',
          });
        }
        break;
      }
      case 'contact_added': {
        const c = config as ContactAddedConfig;
        if (!c.listName.trim()) {
          pushIssue({
            id: `${node.id}-list-name`,
            nodeId: node.id,
            severity: 'error',
            field: 'listName',
            message: 'Target contact list name is required.',
          });
        }
        break;
      }
      case 'visit_profile': {
        const c = config as VisitProfileConfig;
        if (!c.profileSource) {
          pushIssue({
            id: `${node.id}-profile-source`,
            nodeId: node.id,
            severity: 'error',
            field: 'profileSource',
            message: 'LinkedIn profile source is required.',
          });
        }
        break;
      }
      case 'send_connection_request': {
        const c = config as SendConnectionRequestConfig;
        if (c.includeNote && !c.note.trim()) {
          pushIssue({
            id: `${node.id}-note-empty`,
            nodeId: node.id,
            severity: 'error',
            field: 'note',
            message: 'Connection note cannot be empty when "Include note" is enabled.',
          });
        } else if (c.includeNote && c.note.length > 300) {
          pushIssue({
            id: `${node.id}-note-len`,
            nodeId: node.id,
            severity: 'error',
            field: 'note',
            message: `Connection note exceeds LinkedIn's 300-character limit (${c.note.length}/300).`,
          });
        }
        break;
      }
      case 'send_message': {
        const c = config as SendMessageConfig;
        if (!c.message.trim()) {
          pushIssue({
            id: `${node.id}-msg-empty`,
            nodeId: node.id,
            severity: 'error',
            field: 'message',
            message: 'Message body cannot be empty.',
          });
        }
        if (c.channel === 'inmail' && !c.subject.trim()) {
          pushIssue({
            id: `${node.id}-subject-empty`,
            nodeId: node.id,
            severity: 'error',
            field: 'subject',
            message: 'InMail messages require a subject line.',
          });
        }
        break;
      }
      case 'delay': {
        const c = config as DelayConfig;
        if (!c.duration || c.duration <= 0) {
          pushIssue({
            id: `${node.id}-delay-duration`,
            nodeId: node.id,
            severity: 'error',
            field: 'duration',
            message: 'Delay duration must be greater than 0.',
          });
        }
        break;
      }
      case 'schedule': {
        const c = config as ScheduleConfig;
        if (c.days.length === 0) {
          pushIssue({
            id: `${node.id}-schedule-days`,
            nodeId: node.id,
            severity: 'error',
            field: 'days',
            message: 'Select at least one active sending day.',
          });
        }
        if (c.startTime >= c.endTime) {
          pushIssue({
            id: `${node.id}-schedule-window`,
            nodeId: node.id,
            severity: 'error',
            field: 'endTime',
            message: 'End time must be after start time.',
          });
        }
        break;
      }
      case 'if_else':
      case 'condition': {
        const c = config as IfElseConfig | ConditionConfig;
        const needsValue = c.operator !== 'is_true' && c.operator !== 'is_false';
        if (needsValue && !c.value.trim()) {
          pushIssue({
            id: `${node.id}-cond-value`,
            nodeId: node.id,
            severity: 'error',
            field: 'value',
            message: 'Comparison value is required for this operator.',
          });
        }
        const hasYes = outgoing.some((e) => e.sourceHandle === 'yes');
        const hasNo = outgoing.some((e) => e.sourceHandle === 'no');
        if (!hasYes || !hasNo) {
          const missing = !hasYes && !hasNo ? 'Yes and No branches' : !hasYes ? 'Yes branch' : 'No branch';
          pushIssue({
            id: `${node.id}-branch-missing`,
            nodeId: node.id,
            severity: 'warning',
            message: `"${label}" is missing an outgoing connection on ${missing}.`,
          });
        }
        break;
      }
      case 'ab_test': {
        const c = config as AbTestConfig;
        if (c.splitPercentA <= 0 || c.splitPercentA >= 100) {
          pushIssue({
            id: `${node.id}-ab-split`,
            nodeId: node.id,
            severity: 'error',
            field: 'splitPercentA',
            message: 'A/B split percentage must be between 1% and 99%.',
          });
        }
        const hasA = outgoing.some((e) => e.sourceHandle === 'a');
        const hasB = outgoing.some((e) => e.sourceHandle === 'b');
        if (!hasA || !hasB) {
          pushIssue({
            id: `${node.id}-ab-branch-missing`,
            nodeId: node.id,
            severity: 'warning',
            message: `"${label}" should connect both Variant A and Variant B branches.`,
          });
        }
        break;
      }
      default:
        break;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    issuesByNode,
  };
}
