import { Point, CanvasElement } from "@/types/canvas";
import { getElementBounds } from "./renderer";

export function hitTest(
  canvasPoint: Point,
  elements: CanvasElement[]
): CanvasElement | null {
  // Iterate in reverse so topmost (last drawn) element is hit first
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (isPointInElement(canvasPoint, el)) {
      return el;
    }
  }
  return null;
}

function isPointInElement(point: Point, el: CanvasElement): boolean {
  const localX = point.x - el.position.x;
  const localY = point.y - el.position.y;
  const pad = 8; // Hit test padding for thin elements

  switch (el.type) {
    case "freehand": {
      const bounds = getElementBounds(el);
      return (
        localX >= bounds.x - pad &&
        localX <= bounds.x + bounds.w + pad &&
        localY >= bounds.y - pad &&
        localY <= bounds.y + bounds.h + pad
      );
    }
    case "rectangle":
      return (
        localX >= -pad &&
        localX <= el.width + pad &&
        localY >= -pad &&
        localY <= el.height + pad
      );
    case "circle": {
      const nx = localX / (el.radiusX + pad);
      const ny = localY / (el.radiusY + pad);
      return nx * nx + ny * ny <= 1;
    }
    case "line":
    case "arrow": {
      const dx = el.endPoint.x;
      const dy = el.endPoint.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len === 0) return false;
      // Distance from point to line segment
      const t = Math.max(
        0,
        Math.min(1, (localX * dx + localY * dy) / (len * len))
      );
      const projX = t * dx;
      const projY = t * dy;
      const dist = Math.sqrt(
        (localX - projX) ** 2 + (localY - projY) ** 2
      );
      return dist <= pad;
    }
    case "text": {
      const textWidth = el.text.length * el.fontSize * 0.6;
      const lines = el.text.split("\n").length;
      const textHeight = el.fontSize * 1.2 * lines;
      return (
        localX >= -pad &&
        localX <= textWidth + pad &&
        localY >= -pad &&
        localY <= textHeight + pad
      );
    }
    case "image":
      return (
        localX >= -pad &&
        localX <= el.width + pad &&
        localY >= -pad &&
        localY <= el.height + pad
      );
  }
}
