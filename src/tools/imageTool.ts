import { nanoid } from "nanoid";
import { useCanvasStore } from "@/store/canvasStore";
import { Point, ImageElement } from "@/types/canvas";
import { screenToCanvas } from "@/engine/transform";

export function handleImageFile(file: File, dropPoint?: Point): void {
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result as string;
    const img = new Image();
    img.onload = () => {
      const store = useCanvasStore.getState();

      // Scale to max 400px on longest side
      const maxSize = 400;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxSize || h > maxSize) {
        const ratio = Math.min(maxSize / w, maxSize / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      // Place at drop point or center of viewport
      let position: Point;
      if (dropPoint) {
        position = dropPoint;
      } else {
        position = screenToCanvas(
          {
            x: window.innerWidth / 2 - w / 2,
            y: window.innerHeight / 2 - h / 2,
          },
          store.camera
        );
      }

      const element: ImageElement = {
        id: nanoid(),
        type: "image",
        position,
        src: dataUrl,
        width: w,
        height: h,
        style: { strokeColor: "#000000", strokeWidth: 0, fillColor: "transparent" },
        createdAt: Date.now(),
      };

      store.addElement(element);
      store.setSelectedElement(element.id);
      store.setActiveTool("select");
    };
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
}
