import { nanoid } from "nanoid";
import { useCanvasStore } from "@/store/canvasStore";
import { Point } from "@/types/canvas";
import { ToolHandlers } from "./types";

type ShapeType = "rectangle" | "circle" | "line" | "arrow";

export function createShapeTool(shapeType: ShapeType): ToolHandlers {
  let startPoint: Point | null = null;

  return {
    onPointerDown(canvasPoint: Point) {
      const store = useCanvasStore.getState();
      startPoint = { ...canvasPoint };

      const base = {
        id: nanoid(),
        position: { ...canvasPoint },
        style: { ...store.strokeStyle },
        createdAt: Date.now(),
      };

      switch (shapeType) {
        case "rectangle":
          store.startDrawing({
            ...base,
            type: "rectangle",
            width: 0,
            height: 0,
          });
          break;
        case "circle":
          store.startDrawing({
            ...base,
            type: "circle",
            radiusX: 0,
            radiusY: 0,
          });
          break;
        case "line":
          store.startDrawing({
            ...base,
            type: "line",
            endPoint: { x: 0, y: 0 },
          });
          break;
        case "arrow":
          store.startDrawing({
            ...base,
            type: "arrow",
            endPoint: { x: 0, y: 0 },
            headSize: 12,
          });
          break;
      }
    },

    onPointerMove(canvasPoint: Point, event: PointerEvent) {
      const store = useCanvasStore.getState();
      if (!store.isDrawing || !startPoint) return;

      let dx = canvasPoint.x - startPoint.x;
      let dy = canvasPoint.y - startPoint.y;

      switch (shapeType) {
        case "rectangle": {
          let w = Math.abs(dx);
          let h = Math.abs(dy);
          if (event.shiftKey) {
            w = h = Math.max(w, h);
          }
          store.updateCurrentElement({
            position: {
              x: dx >= 0 ? startPoint.x : startPoint.x - w,
              y: dy >= 0 ? startPoint.y : startPoint.y - h,
            },
            width: w,
            height: h,
          });
          break;
        }
        case "circle": {
          let rx = Math.abs(dx);
          let ry = Math.abs(dy);
          if (event.shiftKey) {
            rx = ry = Math.max(rx, ry);
          }
          store.updateCurrentElement({
            radiusX: rx,
            radiusY: ry,
          });
          break;
        }
        case "line":
        case "arrow": {
          if (event.shiftKey) {
            // Snap to 45-degree angles
            const angle =
              Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
            const dist = Math.sqrt(dx * dx + dy * dy);
            dx = Math.cos(angle) * dist;
            dy = Math.sin(angle) * dist;
          }
          store.updateCurrentElement({
            endPoint: { x: dx, y: dy },
          });
          break;
        }
      }
    },

    onPointerUp() {
      const store = useCanvasStore.getState();
      if (!store.isDrawing) return;
      startPoint = null;

      const el = store.currentElement;
      if (!el) {
        store.cancelDrawing();
        return;
      }

      // Check if element is too small
      let tooSmall = false;
      switch (el.type) {
        case "rectangle":
          tooSmall = el.width < 3 && el.height < 3;
          break;
        case "circle":
          tooSmall = el.radiusX < 3 && el.radiusY < 3;
          break;
        case "line":
        case "arrow":
          tooSmall =
            Math.abs(el.endPoint.x) < 3 && Math.abs(el.endPoint.y) < 3;
          break;
      }

      if (tooSmall) {
        store.cancelDrawing();
      } else {
        store.finishDrawing();
      }
    },
  };
}
