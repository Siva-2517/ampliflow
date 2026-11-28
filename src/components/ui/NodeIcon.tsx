import {
  CalendarClock,
  Clock,
  Eye,
  Filter,
  GitBranch,
  MessageSquare,
  Play,
  ScanSearch,
  Split,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { WorkflowNodeKind } from '../../types/workflow';

interface NodeIconProps {
  kind: WorkflowNodeKind;
  className?: string;
}

export function NodeIcon({ kind, className = 'h-4 w-4' }: NodeIconProps) {
  switch (kind) {
    case 'campaign_start':
      return <Play className={className} />;
    case 'contact_added':
      return <UserPlus className={className} />;
    case 'visit_profile':
      return <Eye className={className} />;
    case 'send_connection_request':
      return <UserCheck className={className} />;
    case 'send_message':
      return <MessageSquare className={className} />;
    case 'view_profile':
      return <ScanSearch className={className} />;
    case 'if_else':
      return <GitBranch className={className} />;
    case 'ab_test':
      return <Split className={className} />;
    case 'condition':
      return <Filter className={className} />;
    case 'delay':
      return <Clock className={className} />;
    case 'schedule':
      return <CalendarClock className={className} />;
  }
}
