import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { LayoutGrid, Maximize2, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { NODE_CATALOG } from '../../data/nodeCatalog';
import { useWorkflowStore } from '../../store/useWorkflowStore';
import type { WorkflowNode, WorkflowNodeKind } from '../../types/workflow';
import { edgeTypes, nodeTypes } from '../nodes/nodeRegistry';
import { NodeIcon } from '../ui/NodeIcon';

export function WorkflowCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange);
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange);
  const onConnect = useWorkflowStore((s) => s.onConnect);
  const pushHistory = useWorkflowStore((s) => s.pushHistory);
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);
  const addNodeFromCatalog = useWorkflowStore((s) => s.addNodeFromCatalog);
  const resetToSampleWorkflow = useWorkflowStore((s) => s.resetToSampleWorkflow);
  const autoLayout = useWorkflowStore((s) => s.autoLayout);
  const addToast = useWorkflowStore((s) => s.addToast);

  const dragSnapshotTaken = useRef(false);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(
        'application/ampliflow-node'
      ) as WorkflowNodeKind | '';

      if (!kind) return;

      const position = screenToFlowPosition({
        x: event.clientX - 138,
        y: event.clientY - 40,
      });

      const created = addNodeFromCatalog(kind, position);
      addToast({
        type: 'success',
        title: `Added "${created.data.label}"`,
      });
    },
    [screenToFlowPosition, addNodeFromCatalog, addToast]
  );

  const handleQuickAddNode = (kind: WorkflowNodeKind) => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    const center = rect
      ? screenToFlowPosition({
          x: rect.left + rect.width / 2 - 138,
          y: rect.top + rect.height / 2 - 40,
        })
      : { x: 340, y: 340 };

    const created = addNodeFromCatalog(kind, center);
    setQuickAddOpen(false);
    addToast({
      type: 'success',
      title: `Added "${created.data.label}"`,
    });
  };

  return (
    <div ref={wrapperRef} className="relative h-full w-full flex-1 bg-[#F7F8FA]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onNodeDragStart={() => {
          if (!dragSnapshotTaken.current) {
            pushHistory();
            dragSnapshotTaken.current = true;
          }
        }}
        onNodeDragStop={() => {
          dragSnapshotTaken.current = false;
        }}
        onNodeClick={(_, node) => setSelectedNodeId(node.id)}
        onPaneClick={() => {
          setSelectedNodeId(null);
          setQuickAddOpen(false);
        }}
        fitView
        fitViewOptions={{ padding: 0.18, maxZoom: 1 }}
        minZoom={0.25}
        maxZoom={1.75}
        deleteKeyCode={['Backspace', 'Delete']}
        defaultEdgeOptions={{
          type: 'workflowEdge',
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.25}
          color="#D5DBE5"
        />

        <Controls
          showInteractive={false}
          className="!rounded-xl !border !border-[#E7EAF0] !bg-white !shadow-sm"
        />

        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => {
            const wfNode = node as WorkflowNode;
            const group = wfNode.data?.visualGroup;
            if (group === 'trigger') return '#10B981';
            if (group === 'delay') return '#F59E0B';
            if (group === 'condition' || group === 'branch') return '#8B5CF6';
            return '#4F46E5';
          }}
          maskColor="rgba(247, 248, 250, 0.72)"
          className="!hidden !rounded-xl !border !border-[#E7EAF0] !bg-white !shadow-sm sm:!block"
        />

        {/* Top-left Canvas Quick Controls */}
        <Panel position="top-left" className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setQuickAddOpen((prev) => !prev)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-xs font-medium text-[#171923] shadow-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <Plus className="h-3.5 w-3.5 text-indigo-600" />
              <span>Add Node</span>
            </button>

            {quickAddOpen && (
              <div className="panel-scroll absolute left-0 top-10 z-30 max-h-80 w-64 overflow-y-auto rounded-xl border border-[#E7EAF0] bg-white p-1.5 shadow-xl shadow-slate-900/10">
                <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#697386]">
                  Insert Step
                </p>
                {NODE_CATALOG.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => handleQuickAddNode(item.kind)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-[#F7F8FA]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                      <NodeIcon kind={item.kind} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#171923]">
                        {item.label}
                      </p>
                      <p className="truncate text-[10.5px] text-[#697386]">
                        {item.shortDescription}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              autoLayout();
              requestAnimationFrame(() =>
                fitView({ padding: 0.18, duration: 250 })
              );
            }}
            title="Automatically arrange nodes with even spacing"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-xs font-medium text-[#697386] shadow-xs transition-colors hover:text-[#171923]"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Auto Layout</span>
          </button>

          <button
            type="button"
            onClick={() => fitView({ padding: 0.2, duration: 250 })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-xs font-medium text-[#697386] shadow-xs transition-colors hover:text-[#171923]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Fit View</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetToSampleWorkflow();
              requestAnimationFrame(() =>
                fitView({ padding: 0.18, duration: 250 })
              );
            }}
            title="Reset to sample SaaS Founder Outreach workflow"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-2.5 text-xs font-medium text-[#697386] shadow-xs transition-colors hover:text-[#171923]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset Sample</span>
          </button>
        </Panel>
      </ReactFlow>

      {/* Empty Canvas State */}
      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-[#E7EAF0] bg-white p-6 text-center shadow-sm">
            <h3 className="text-sm font-semibold text-[#171923]">
              Your workflow canvas is empty
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#697386]">
              Drag a trigger block from the left library to begin, or restore the
              sample SaaS Founder Outreach sequence.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickAddNode('campaign_start')}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Add Campaign Start
              </button>
              <button
                type="button"
                onClick={resetToSampleWorkflow}
                className="rounded-lg border border-[#E7EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#171923] hover:bg-[#F7F8FA]"
              >
                Load Sample
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
