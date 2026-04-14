import { nanoid } from "nanoid";
import { useCanvasStore } from "@/store/canvasStore";
import { Point, TextElement } from "@/types/canvas";
import { ToolHandlers } from "./types";

export function createTextTool(): ToolHandlers {
  return {
    onPointerDown(canvasPoint: Point) {
      const store = useCanvasStore.getState();
      const element: TextElement = {
        id: nanoid(),
        type: "text",
        position: { ...canvasPoint },
        text: "",
        fontSize: 24,
        fontFamily: "sans-serif",
        style: { ...store.strokeStyle },
        createdAt: Date.now(),
      };
      store.addElement(element);
      store.setSelectedElement(element.id);
      store.setIsEditingText(true);
    },

    onPointerMove() {},
    onPointerUp() {},
  };
}
