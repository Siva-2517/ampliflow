import {
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  LayoutDashboard,
  Plug,
  Send,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type { AppNavSection } from '../../types/workflow';

const NAV_ITEMS: Array<{
  id: AppNavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'campaigns', label: 'Campaigns', icon: Send, badge: 'Builder' },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1280 : false
  );
  const activeNav = useWorkflowStore((s) => s.activeNav);
  const setActiveNav = useWorkflowStore((s) => s.setActiveNav);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1280) {
        setCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden md:flex shrink-0 flex-col border-r border-[#E7EAF0] bg-white transition-all duration-200 ${
        collapsed ? 'w-[64px]' : 'w-[208px]'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-[#E7EAF0] px-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate text-[15px] font-semibold tracking-tight text-[#171923]">
                Ampliflow
              </span>
              <span className="block truncate text-[10.5px] font-medium text-[#697386]">
                Cloud Outreach
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-md p-1 text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]"
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <ChevronsLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 px-2.5 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-50/90 text-indigo-700'
                  : 'text-[#697386] hover:bg-[#F7F8FA] hover:text-[#171923]'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive
                    ? 'text-indigo-600'
                    : 'text-[#697386] group-hover:text-[#171923]'
                }`}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-[#697386]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Workspace & User Profile */}
      <div className="border-t border-[#E7EAF0] p-2.5">
        {!collapsed ? (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-[#EEF0F5] bg-[#F8F9FB] px-2.5 py-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#171923]">
                <span className="truncate">Growth Studio HQ</span>
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <p className="mt-0.5 text-[10.5px] text-[#697386]">
                Cloud Seat · Safe Pacing On
              </p>
            </div>

            <div className="flex items-center gap-2.5 px-1 py-0.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171923] text-xs font-semibold text-white">
                AR
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-[#171923]">
                  Aarav Mehta
                </p>
                <p className="truncate text-[11px] text-[#697386]">
                  aarav@ampliflow.in
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              title="Aarav Mehta — Growth Studio HQ"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171923] text-xs font-semibold text-white"
            >
              AR
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
