import { ReactFlowProvider } from '@xyflow/react';
import { useEffect, useState } from 'react';
import { AppSidebar } from './components/layout/AppSidebar';
import { SecondaryView } from './components/layout/SecondaryView';
import { TopHeader } from './components/layout/TopHeader';
import { LaunchCampaignModal } from './components/modals/LaunchCampaignModal';
import { PreviewModal } from './components/modals/PreviewModal';
import { RightInspectorPanel } from './components/panels/RightInspectorPanel';
import { NodeLibrary } from './components/sidebar/NodeLibrary';
import { ToastContainer } from './components/ui/ToastContainer';
import { BottomStatusBar } from './components/workflow/BottomStatusBar';
import { WorkflowCanvas } from './components/workflow/WorkflowCanvas';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useWorkflowStore } from './store/useWorkflowStore';

export function App() {
  useKeyboardShortcuts();

  const activeNav = useWorkflowStore((s) => s.activeNav);
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId);

  const [libraryOpen, setLibraryOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Keep canvas spacious when viewport resizes below 1280px
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1280) {
        setLibraryOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Automatically open inspector drawer on smaller viewports when a node is clicked
  useEffect(() => {
    if (selectedNodeId && window.innerWidth < 1024) {
      setMobileInspectorOpen(true);
    }
  }, [selectedNodeId]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F7F8FA] text-[#171923]">
      <AppSidebar />

      {activeNav === 'campaigns' ? (
        <ReactFlowProvider>
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <TopHeader
              libraryOpen={libraryOpen}
              onToggleLibrary={() => setLibraryOpen((prev) => !prev)}
              onOpenMobileInspector={() => setMobileInspectorOpen(true)}
            />

            <div className="relative flex min-h-0 flex-1 overflow-hidden">
              {/* Docked Node Library on xl+ (1280px+); overlay drawer below xl */}
              <div className="hidden h-full xl:block">
                <NodeLibrary open={libraryOpen} />
              </div>

              {libraryOpen && (
                <div className="fixed inset-0 z-40 flex xl:hidden">
                  <NodeLibrary
                    open={libraryOpen}
                    onCloseMobile={() => setLibraryOpen(false)}
                  />
                  <div
                    onClick={() => setLibraryOpen(false)}
                    className="flex-1 bg-slate-900/25 backdrop-blur-[1px]"
                  />
                </div>
              )}

              <WorkflowCanvas />

              <RightInspectorPanel
                mobileOpen={mobileInspectorOpen}
                onCloseMobile={() => setMobileInspectorOpen(false)}
              />
            </div>

            <BottomStatusBar />
          </div>

          <PreviewModal />
          <LaunchCampaignModal />
        </ReactFlowProvider>
      ) : (
        <SecondaryView />
      )}

      <ToastContainer />
    </div>
  );
}

export default App;
