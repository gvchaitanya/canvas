import getStroke from "perfect-freehand";
import { applyCameraTransform } from "./transform";
import {
  Camera,
  CanvasElement,
  FreehandElement,
  RectangleElement,
  CircleElement,
  LineElement,
  ArrowElement,
  TextElement,
  ImageElement,
} from "@/types/canvas";

const imageCache = new Map<string, HTMLImageElement>();

function getSvgPathFromStroke(stroke: number[][]): string {
  if (stroke.length === 0) return "";

  const d: string[] = [];
  d.push(`M ${stroke[0][0].toFixed(2)} ${stroke[0][1].toFixed(2)}`);

  for (let i = 0; i < stroke.length - 1; i++) {
    const current = stroke[i];
    const next = stroke[i + 1];
    const midX = ((current[0] + next[0]) / 2).toFixed(2);
    const midY = ((current[1] + next[1]) / 2).toFixed(2);
    d.push(`Q ${current[0].toFixed(2)} ${current[1].toFixed(2)} ${midX} ${midY}`);
  }

  d.push("Z");
  return d.join(" ");
}

function drawFreehand(ctx: CanvasRenderingContext2D, el: FreehandElement): void {
  if (el.points.length < 2) return;

  const outlinePoints = getStroke(el.points, {
    size: el.style.strokeWidth * 4,
    thinning: 0.5,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: true,
  });

  const pathStr = getSvgPathFromStroke(outlinePoints);
  if (!pathStr) return;

  const path = new Path2D(pathStr);
  ctx.fillStyle = el.style.strokeColor;
  ctx.fill(path);
}

function drawRectangle(ctx: CanvasRenderingContext2D, el: RectangleElement): void {
  ctx.beginPath();
  ctx.rect(0, 0, el.width, el.height);
  if (el.style.fillColor !== "transparent") {
    ctx.fillStyle = el.style.fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = el.style.strokeColor;
  ctx.lineWidth = el.style.strokeWidth;
  ctx.stroke();
}

function drawCircle(ctx: CanvasRenderingContext2D, el: CircleElement): void {
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.abs(el.radiusX), Math.abs(el.radiusY), 0, 0, Math.PI * 2);
  if (el.style.fillColor !== "transparent") {
    ctx.fillStyle = el.style.fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = el.style.strokeColor;
  ctx.lineWidth = el.style.strokeWidth;
  ctx.stroke();
}

function drawLine(ctx: CanvasRenderingContext2D, el: LineElement): void {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(el.endPoint.x, el.endPoint.y);
  ctx.strokeStyle = el.style.strokeColor;
  ctx.lineWidth = el.style.strokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawArrow(ctx: CanvasRenderingContext2D, el: ArrowElement): void {
  // Draw line
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(el.endPoint.x, el.endPoint.y);
  ctx.strokeStyle = el.style.strokeColor;
  ctx.lineWidth = el.style.strokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // Draw arrowhead
  const angle = Math.atan2(el.endPoint.y, el.endPoint.x);
  const hs = el.headSize;
  ctx.beginPath();
  ctx.moveTo(el.endPoint.x, el.endPoint.y);
  ctx.lineTo(
    el.endPoint.x - hs * Math.cos(angle - Math.PI / 6),
    el.endPoint.y - hs * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    el.endPoint.x - hs * Math.cos(angle + Math.PI / 6),
    el.endPoint.y - hs * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fillStyle = el.style.strokeColor;
  ctx.fill();
}

function drawText(ctx: CanvasRenderingContext2D, el: TextElement): void {
  if (!el.text) return;
  ctx.font = `${el.fontSize}px ${el.fontFamily}`;
  ctx.fillStyle = el.style.strokeColor;
  ctx.textBaseline = "top";

  const lines = el.text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 0, i * el.fontSize * 1.2);
  }
}

function drawImage(ctx: CanvasRenderingContext2D, el: ImageElement): void {
  let img = imageCache.get(el.id);
  if (!img) {
    img = new Image();
    img.src = el.src;
    imageCache.set(el.id, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, 0, 0, el.width, el.height);
  }
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  isSelected: boolean,
  zoom: number
): void {
  ctx.save();
  ctx.translate(el.position.x, el.position.y);

  switch (el.type) {
    case "freehand":
      drawFreehand(ctx, el);
      break;
    case "rectangle":
      drawRectangle(ctx, el);
      break;
    case "circle":
      drawCircle(ctx, el);
      break;
    case "line":
      drawLine(ctx, el);
      break;
    case "arrow":
      drawArrow(ctx, el);
      break;
    case "text":
      drawText(ctx, el);
      break;
    case "image":
      drawImage(ctx, el);
      break;
  }

  if (isSelected) {
    drawSelectionBox(ctx, el, zoom);
  }

  ctx.restore();
}

function getElementBounds(el: CanvasElement): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  switch (el.type) {
    case "rectangle":
      return { x: 0, y: 0, w: el.width, h: el.height };
    case "circle":
      return {
        x: -el.radiusX,
        y: -el.radiusY,
        w: el.radiusX * 2,
        h: el.radiusY * 2,
      };
    case "line":
    case "arrow":
      return {
        x: Math.min(0, el.endPoint.x),
        y: Math.min(0, el.endPoint.y),
        w: Math.abs(el.endPoint.x),
        h: Math.abs(el.endPoint.y),
      };
    case "text":
      return { x: 0, y: 0, w: el.text.length * el.fontSize * 0.6, h: el.fontSize };
    case "image":
      return { x: 0, y: 0, w: el.width, h: el.height };
    case "freehand": {
      if (el.points.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      for (const pt of el.points) {
        minX = Math.min(minX, pt[0]);
        minY = Math.min(minY, pt[1]);
        maxX = Math.max(maxX, pt[0]);
        maxY = Math.max(maxY, pt[1]);
      }
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
  }
}

function drawSelectionBox(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  zoom: number
): void {
  const bounds = getElementBounds(el);
  const pad = 6 / zoom;
  ctx.setLineDash([5 / zoom, 5 / zoom]);
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 1.5 / zoom;
  ctx.strokeRect(
    bounds.x - pad,
    bounds.y - pad,
    bounds.w + pad * 2,
    bounds.h + pad * 2
  );
  ctx.setLineDash([]);
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  elements: CanvasElement[],
  currentElement: CanvasElement | null,
  camera: Camera,
  selectedElementId: string | null
): void {
  const dpr = window.devicePixelRatio || 1;

  // Clear with identity transform
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

  // Draw subtle grid dots
  drawGrid(ctx, camera, canvas.width / dpr, canvas.height / dpr);

  // Apply camera
  applyCameraTransform(ctx, camera, dpr);

  // Draw all committed elements
  for (const el of elements) {
    drawElement(ctx, el, el.id === selectedElementId, camera.zoom);
  }

  // Draw element currently being created
  if (currentElement) {
    drawElement(ctx, currentElement, false, camera.zoom);
  }
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  width: number,
  height: number
): void {
  const gridSize = 30;
  const dotSize = 1;

  // Only show grid when zoomed in enough
  if (camera.zoom < 0.3) return;

  const opacity = Math.min(1, (camera.zoom - 0.3) * 1.5);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.15 * opacity})`;

  const startX = (-camera.x / camera.zoom) - gridSize;
  const startY = (-camera.y / camera.zoom) - gridSize;
  const endX = startX + width / camera.zoom + gridSize * 2;
  const endY = startY + height / camera.zoom + gridSize * 2;

  const gridStartX = Math.floor(startX / gridSize) * gridSize;
  const gridStartY = Math.floor(startY / gridSize) * gridSize;

  // Apply camera for grid drawing
  ctx.save();
  ctx.setTransform(
    camera.zoom * (window.devicePixelRatio || 1),
    0,
    0,
    camera.zoom * (window.devicePixelRatio || 1),
    camera.x * (window.devicePixelRatio || 1),
    camera.y * (window.devicePixelRatio || 1)
  );

  for (let x = gridStartX; x < endX; x += gridSize) {
    for (let y = gridStartY; y < endY; y += gridSize) {
      ctx.beginPath();
      ctx.arc(x, y, dotSize / camera.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function exportCanvasToPng(elements: CanvasElement[]): void {
  if (elements.length === 0) return;

  const padding = 40;

  // Compute bounding box of all elements in canvas space
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const el of elements) {
    const bounds = getElementBounds(el);
    const left = el.position.x + bounds.x;
    const top = el.position.y + bounds.y;
    const right = left + bounds.w;
    const bottom = top + bounds.h;
    minX = Math.min(minX, left);
    minY = Math.min(minY, top);
    maxX = Math.max(maxX, right);
    maxY = Math.max(maxY, bottom);
  }

  const width = maxX - minX + padding * 2;
  const height = maxY - minY + padding * 2;

  // Create offscreen canvas
  const offscreen = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  offscreen.width = width * dpr;
  offscreen.height = height * dpr;

  const ctx = offscreen.getContext("2d");
  if (!ctx) return;

  // White background
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Translate so all elements are offset into view
  ctx.setTransform(dpr, 0, 0, dpr, (padding - minX) * dpr, (padding - minY) * dpr);

  // Draw all elements without selection
  for (const el of elements) {
    drawElement(ctx, el, false, 1);
  }

  // Trigger download
  offscreen.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "canvas-export.png";
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

export { getElementBounds };
