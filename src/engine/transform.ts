import { Point, Camera } from "@/types/canvas";

export function screenToCanvas(screenPt: Point, camera: Camera): Point {
  return {
    x: (screenPt.x - camera.x) / camera.zoom,
    y: (screenPt.y - camera.y) / camera.zoom,
  };
}

export function canvasToScreen(canvasPt: Point, camera: Camera): Point {
  return {
    x: canvasPt.x * camera.zoom + camera.x,
    y: canvasPt.y * camera.zoom + camera.y,
  };
}

export function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  dpr: number
): void {
  ctx.setTransform(
    camera.zoom * dpr,
    0,
    0,
    camera.zoom * dpr,
    camera.x * dpr,
    camera.y * dpr
  );
}
