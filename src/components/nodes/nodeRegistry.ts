import type { EdgeTypes, NodeTypes } from '@xyflow/react';
import { WorkflowEdge } from '../workflow/WorkflowEdge';
import { WorkflowNodeCard } from './WorkflowNodeCard';

export const nodeTypes: NodeTypes = {
  workflowNode: WorkflowNodeCard,
};

export const edgeTypes: EdgeTypes = {
  workflowEdge: WorkflowEdge,
};
