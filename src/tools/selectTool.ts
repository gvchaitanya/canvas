import { useCanvasStore } from "@/store/canvasStore";
import { Point } from "@/types/canvas";
import { hitTest } from "@/engine/hitTest";
import { ToolHandlers } from "./types";

export function createSelectTool(): ToolHandlers {
  let dragOffset: Point | null = null;
  let isDragging = false;

  return {
    onPointerDown(canvasPoint: Point) {
      const store = useCanvasStore.getState();
      const hit = hitTest(canvasPoint, store.elements);

      if (hit) {
        store.setSelectedElement(hit.id);
        dragOffset = {
          x: canvasPoint.x - hit.position.x,
          y: canvasPoint.y - hit.position.y,
        };
        isDragging = true;
      } else {
        store.setSelectedElement(null);
        isDragging = false;
        dragOffset = null;
      }
    },

    onPointerMove(canvasPoint: Point) {
      const store = useCanvasStore.getState();
      if (!isDragging || !dragOffset || !store.selectedElementId) return;

      store.updateElement(store.selectedElementId, {
        position: {
          x: canvasPoint.x - dragOffset.x,
          y: canvasPoint.y - dragOffset.y,
        },
      });
    },

    onPointerUp() {
      isDragging = false;
      dragOffset = null;
    },
  };
}
