import { useReactFlow } from '@xyflow/react';
import { ChevronDown, GripVertical, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NODE_CATALOG, NODE_CATEGORY_META } from '../../data/nodeCatalog';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type { NodeCategory, WorkflowNodeKind } from '../../types/workflow';
import { NodeIcon } from '../ui/NodeIcon';

interface NodeLibraryProps {
  open: boolean;
  onCloseMobile?: () => void;
}

const CATEGORY_ACCENTS: Record<NodeCategory, string> = {
  triggers: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
  actions: 'bg-indigo-50 text-indigo-600 ring-indigo-200/70',
  logic: 'bg-violet-50 text-violet-600 ring-violet-200/70',
  timing: 'bg-amber-50 text-amber-600 ring-amber-200/70',
};

export function NodeLibrary({ open, onCloseMobile }: NodeLibraryProps) {
  const [search, setSearch] = useState('');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const addNodeFromCatalog = useWorkflowStore((s) => s.addNodeFromCatalog);
  const nodes = useWorkflowStore((s) => s.nodes);
  const addToast = useWorkflowStore((s) => s.addToast);
  const { screenToFlowPosition } = useReactFlow();

  const filteredByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NODE_CATEGORY_META.map((cat) => {
      const items = NODE_CATALOG.filter((item) => {
        if (item.category !== cat.id) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q)
        );
      });
      return { ...cat, items };
    }).filter((group) => group.items.length > 0);
  }, [search]);

  const toggleCategory = (catId: string) => {
    setCollapsedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    kind: WorkflowNodeKind
  ) => {
    event.dataTransfer.setData('application/ampliflow-node', kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleQuickInsert = (kind: WorkflowNodeKind, label: string) => {
    // Place cleanly below the lowest existing node without overlapping
    const lowestNode = nodes.reduce<(typeof nodes)[number] | null>(
      (lowest, n) => (!lowest || n.position.y > lowest.position.y ? n : lowest),
      null
    );
    const fallbackPos = lowestNode
      ? {
          x: lowestNode.position.x + 40,
          y:
            lowestNode.position.y +
            (lowestNode.data.visualGroup === 'delay' ? 135 : 250),
        }
      : screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });

    addNodeFromCatalog(kind, fallbackPos);
    addToast({
      type: 'success',
      title: `Added "${label}" to canvas`,
    });
    onCloseMobile?.();
  };

  if (!open) return null;

  return (
    <aside
      aria-label="Node library"
      className="flex h-full w-[264px] shrink-0 flex-col border-r border-[#E7EAF0] bg-white"
    >
      {/* Library Header + Search */}
      <div className="border-b border-[#E7EAF0] p-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[13px] font-semibold text-[#171923]">
              Workflow Blocks
            </h2>
            <p className="text-[11px] text-[#697386]">
              Drag onto canvas or click +
            </p>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close node library"
              className="rounded-md p-1 text-[#697386] hover:bg-[#F7F8FA] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9AA2B1]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions, delays, logic..."
            aria-label="Search workflow nodes"
            className="h-8 w-full rounded-lg border border-[#E7EAF0] bg-[#F7F8FA] pl-8 pr-7 text-[12.5px] text-[#171923] placeholder:text-[#9AA2B1] focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#9AA2B1] hover:text-[#171923]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Categorized Node List */}
      <div className="panel-scroll flex-1 space-y-4 overflow-y-auto p-3">
        {filteredByCategory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E7EAF0] p-4 text-center">
            <p className="text-xs font-medium text-[#171923]">
              No matching blocks
            </p>
            <p className="mt-1 text-[11px] text-[#697386]">
              Try searching &ldquo;message&rdquo;, &ldquo;delay&rdquo;, or &ldquo;visit&rdquo;.
            </p>
          </div>
        ) : (
          filteredByCategory.map((group) => {
            const isCollapsed = Boolean(collapsedCats[group.id]) && !search;
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleCategory(group.id)}
                  className="mb-1.5 flex w-full items-center justify-between text-left text-[10.5px] font-semibold tracking-wider text-[#697386] hover:text-[#171923]"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>

                {!isCollapsed && (
                  <div className="space-y-1.5">
                    {group.items.map((item) => (
                      <div
                        key={item.kind}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item.kind)}
                        className="group flex cursor-grab items-start gap-2.5 rounded-lg border border-[#E7EAF0] bg-white p-2 transition-all hover:border-indigo-300 hover:bg-[#FAFBFD] hover:shadow-xs active:cursor-grabbing"
                      >
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ring-1 ${CATEGORY_ACCENTS[item.category]}`}
                        >
                          <NodeIcon kind={item.kind} className="h-3.5 w-3.5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[12.5px] font-medium text-[#171923]">
                              {item.label}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickInsert(item.kind, item.label)
                                }
                                title={`Add ${item.label}`}
                                aria-label={`Add ${item.label} to canvas`}
                                className="flex h-5 w-5 items-center justify-center rounded text-[#697386] opacity-0 transition-opacity hover:bg-indigo-50 hover:text-indigo-600 group-hover:opacity-100"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                              <GripVertical className="h-3.5 w-3.5 text-[#CBD5E1] group-hover:text-[#9AA2B1]" />
                            </div>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#697386]">
                            {item.shortDescription}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
