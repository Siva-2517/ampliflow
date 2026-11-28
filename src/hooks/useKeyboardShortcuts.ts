import { useEffect } from 'react';
import { useWorkflowStore } from '../store/useWorkflowStore';

export function useKeyboardShortcuts(): void {
  const undo = useWorkflowStore((s) => s.undo);
  const redo = useWorkflowStore((s) => s.redo);
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId);
  const duplicateNode = useWorkflowStore((s) => s.duplicateNode);
  const setSelectedNodeId = useWorkflowStore((s) => s.setSelectedNodeId);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        if (!isTyping) {
          setSelectedNodeId(null);
        }
        return;
      }

      if (isTyping) return;

      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod) return;

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        redo();
      } else if (key === 'd' && selectedNodeId) {
        event.preventDefault();
        duplicateNode(selectedNodeId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectedNodeId, duplicateNode, setSelectedNodeId]);
}
