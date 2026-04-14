import { Point } from "@/types/canvas";

export interface ToolHandlers {
  onPointerDown: (canvasPoint: Point, event: PointerEvent) => void;
  onPointerMove: (canvasPoint: Point, event: PointerEvent) => void;
  onPointerUp: (canvasPoint: Point, event: PointerEvent) => void;
}
