import { nanoid } from "nanoid";
import { useCanvasStore } from "@/store/canvasStore";
import { FreehandElement, Point } from "@/types/canvas";
import { ToolHandlers } from "./types";

export function createDrawTool(): ToolHandlers {
  return {
    onPointerDown(canvasPoint: Point, event: PointerEvent) {
      const store = useCanvasStore.getState();
      const element: FreehandElement = {
        id: nanoid(),
        type: "freehand",
        position: { x: canvasPoint.x, y: canvasPoint.y },
        points: [[0, 0, event.pressure || 0.5]],
        style: { ...store.strokeStyle },
        createdAt: Date.now(),
      };
      store.startDrawing(element);
    },

    onPointerMove(canvasPoint: Point, event: PointerEvent) {
      const store = useCanvasStore.getState();
      if (!store.isDrawing || !store.currentElement) return;
      if (store.currentElement.type !== "freehand") return;

      const pos = store.currentElement.position;
      const newPoint = [
        canvasPoint.x - pos.x,
        canvasPoint.y - pos.y,
        event.pressure || 0.5,
      ];
      const newPoints = [...store.currentElement.points, newPoint];
      store.updateCurrentElement({ points: newPoints });
    },

    onPointerUp() {
      const store = useCanvasStore.getState();
      if (!store.isDrawing) return;
      if (
        store.currentElement?.type === "freehand" &&
        store.currentElement.points.length < 2
      ) {
        store.cancelDrawing();
      } else {
        store.finishDrawing();
      }
    },
  };
}
