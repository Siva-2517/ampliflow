import {
  Activity,
  BarChart3,
  CheckCircle2,
  GitBranch,
  Plug,
  Settings,
  Users,
} from 'lucide-react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import { SAMPLE_PROSPECTS } from '../../utils/personalization';

export function SecondaryView() {
  const activeNav = useWorkflowStore((s) => s.activeNav);
  const setActiveNav = useWorkflowStore((s) => s.setActiveNav);
  const campaignName = useWorkflowStore((s) => s.campaignName);
  const campaignStatus = useWorkflowStore((s) => s.campaignStatus);
  const nodes = useWorkflowStore((s) => s.nodes);

  const metaMap = {
    dashboard: {
      title: 'Workspace Overview',
      subtitle: 'Live cloud outreach health and active campaign pacing',
      icon: Activity,
    },
    contacts: {
      title: 'Prospects & Lists',
      subtitle: 'Enriched LinkedIn leads synced from Sales Navigator & CSV',
      icon: Users,
    },
    analytics: {
      title: 'Outreach Analytics',
      subtitle: 'Acceptance rates, reply conversion, and step drop-off',
      icon: BarChart3,
    },
    integrations: {
      title: 'Connected Integrations',
      subtitle: 'CRM sync, webhooks, and LinkedIn cloud sessions',
      icon: Plug,
    },
    settings: {
      title: 'Workspace Settings',
      subtitle: 'Daily safety limits, team permissions, and quiet hours',
      icon: Settings,
    },
  } as const;

  const current =
    activeNav === 'campaigns' ? metaMap.dashboard : metaMap[activeNav];
  const Icon = current.icon;

  return (
    <main className="flex-1 overflow-y-auto bg-[#F7F8FA] p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7EAF0] pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7EAF0] bg-white text-indigo-600 shadow-xs">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#171923]">
                {current.title}
              </h1>
              <p className="text-xs text-[#697386]">{current.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveNav('campaigns')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Open Workflow Builder</span>
          </button>
        </div>

        {/* Active Campaign Card */}
        <div className="rounded-xl border border-[#E7EAF0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium text-[#697386]">
                Current Campaign Sequence
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#171923]">
                {campaignName}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  campaignStatus === 'active'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#E7EAF0] bg-[#F7F8FA] text-[#697386]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {campaignStatus === 'active' ? 'Active (Simulated)' : 'Draft'}
              </span>
              <button
                type="button"
                onClick={() => setActiveNav('campaigns')}
                className="rounded-lg border border-[#E7EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#171923] hover:bg-[#F7F8FA]"
              >
                Edit {nodes.length} Steps
              </button>
            </div>
          </div>
        </div>

        {/* Contextual Content per Section */}
        {activeNav === 'contacts' ? (
          <div className="overflow-hidden rounded-xl border border-[#E7EAF0] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7EAF0] bg-[#F8F9FB] text-[#697386]">
                <tr>
                  <th className="px-4 py-3 font-medium">Prospect</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Industry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F5]">
                {SAMPLE_PROSPECTS.map((p) => (
                  <tr key={p.firstName} className="hover:bg-[#FAFBFD]">
                    <td className="px-4 py-3 font-medium text-[#171923]">
                      {p.firstName} {p.lastName}
                    </td>
                    <td className="px-4 py-3 text-[#697386]">{p.role}</td>
                    <td className="px-4 py-3 text-[#171923]">{p.company}</td>
                    <td className="px-4 py-3 text-[#697386]">{p.industry}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E7EAF0] bg-white p-4">
              <p className="text-xs text-[#697386]">Cloud Safety Score</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700">
                98%
              </p>
              <p className="mt-1 text-[11px] text-[#697386]">
                Within LinkedIn daily thresholds
              </p>
            </div>
            <div className="rounded-xl border border-[#E7EAF0] bg-white p-4">
              <p className="text-xs text-[#697386]">Invite Acceptance Target</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171923]">
                42.4%
              </p>
              <p className="mt-1 text-[11px] text-[#697386]">
                Warm profile visit + personalized note
              </p>
            </div>
            <div className="rounded-xl border border-[#E7EAF0] bg-white p-4">
              <p className="text-xs text-[#697386]">Active Workflow Nodes</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-indigo-700">
                {nodes.length}
              </p>
              <p className="mt-1 text-[11px] text-[#697386]">
                Synced locally in browser storage
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
