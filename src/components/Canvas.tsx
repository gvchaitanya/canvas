"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { renderScene } from "@/engine/renderer";
import { screenToCanvas, canvasToScreen } from "@/engine/transform";
import { createDrawTool } from "@/tools/drawTool";
import { createShapeTool } from "@/tools/shapeTool";
import { createTextTool } from "@/tools/textTool";
import { createSelectTool } from "@/tools/selectTool";
import { handleImageFile } from "@/tools/imageTool";
import { ToolHandlers } from "@/tools/types";
import { ToolType } from "@/types/canvas";

// Create persistent tool instances
const tools: Record<string, ToolHandlers> = {
  draw: createDrawTool(),
  rectangle: createShapeTool("rectangle"),
  circle: createShapeTool("circle"),
  line: createShapeTool("line"),
  arrow: createShapeTool("arrow"),
  text: createTextTool(),
  select: createSelectTool(),
};

const TOOL_CURSORS: Partial<Record<ToolType, string>> = {
  select: "default",
  hand: "grab",
  draw: "crosshair",
  rectangle: "crosshair",
  circle: "crosshair",
  line: "crosshair",
  arrow: "crosshair",
  text: "text",
  image: "default",
};

const SHORTCUT_MAP: Record<string, ToolType> = {
  v: "select",
  h: "hand",
  d: "draw",
  r: "rectangle",
  o: "circle",
  l: "line",
  a: "arrow",
  t: "text",
  i: "image",
};

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const isPanningRef = useRef(false);
  const lastPanPointRef = useRef({ x: 0, y: 0 });
  const spaceHeldRef = useRef(false);
  const prevToolRef = useRef<ToolType | null>(null);

  const [textEditing, setTextEditing] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  // Resize handler
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
  }, []);

  // Render loop
  useEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function loop() {
      const state = useCanvasStore.getState();
      renderScene(
        ctx!,
        canvas!,
        state.elements,
        state.currentElement,
        state.camera,
        state.selectedElementId
      );
      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [handleResize]);

  // localStorage persistence
  useEffect(() => {
    const store = useCanvasStore.getState();
    store.loadFromStorage();

    let elementTimeout: ReturnType<typeof setTimeout>;
    let cameraTimeout: ReturnType<typeof setTimeout>;

    const unsubElements = useCanvasStore.subscribe(
      (s) => s.elements,
      (elements) => {
        clearTimeout(elementTimeout);
        elementTimeout = setTimeout(() => {
          try {
            localStorage.setItem("canvas-elements", JSON.stringify(elements));
          } catch {
            // localStorage full
          }
        }, 500);
      }
    );

    const unsubCamera = useCanvasStore.subscribe(
      (s) => s.camera,
      (camera) => {
        clearTimeout(cameraTimeout);
        cameraTimeout = setTimeout(() => {
          localStorage.setItem("canvas-camera", JSON.stringify(camera));
        }, 500);
      }
    );

    return () => {
      unsubElements();
      unsubCamera();
      clearTimeout(elementTimeout);
      clearTimeout(cameraTimeout);
    };
  }, []);

  // Text editing overlay: watch for when text editing starts
  useEffect(() => {
    const unsub = useCanvasStore.subscribe(
      (s) => ({ isEditingText: s.isEditingText, selectedElementId: s.selectedElementId }),
      ({ isEditingText, selectedElementId }) => {
        if (isEditingText && selectedElementId) {
          const state = useCanvasStore.getState();
          const el = state.elements.find((e) => e.id === selectedElementId);
          if (el && el.type === "text") {
            const screenPos = canvasToScreen(el.position, state.camera);
            setTextEditing({ id: el.id, x: screenPos.x, y: screenPos.y });
          }
        } else {
          setTextEditing(null);
        }
      }
    );
    return unsub;
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const store = useCanvasStore.getState();

      // Tool shortcuts
      const tool = SHORTCUT_MAP[e.key.toLowerCase()];
      if (tool && !e.ctrlKey && !e.metaKey) {
        if (tool === "image") {
          // Trigger file input via toolbar
          const input = document.querySelector(
            'input[type="file"][accept="image/*"]'
          ) as HTMLInputElement;
          input?.click();
        } else {
          store.setActiveTool(tool);
        }
        return;
      }

      // Delete
      if ((e.key === "Delete" || e.key === "Backspace") && store.selectedElementId) {
        store.deleteElement(store.selectedElementId);
        return;
      }

      // Space for temporary hand tool
      if (e.key === " " && !spaceHeldRef.current) {
        e.preventDefault();
        spaceHeldRef.current = true;
        prevToolRef.current = store.activeTool;
        if (canvasRef.current) canvasRef.current.style.cursor = "grab";
      }

      // Zoom shortcuts
      if ((e.key === "=" || e.key === "+") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        store.zoomCamera(-200, {
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
      }
      if (e.key === "-" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        store.zoomCamera(200, {
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
      }
      if (e.key === "0" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        store.setCamera({ x: 0, y: 0, zoom: 1 });
      }
    }

    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === " ") {
        spaceHeldRef.current = false;
        if (prevToolRef.current) {
          const cursor = TOOL_CURSORS[prevToolRef.current] || "default";
          if (canvasRef.current) canvasRef.current.style.cursor = cursor;
          prevToolRef.current = null;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Pointer events
  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.button === 2) return; // Ignore right click

    const store = useCanvasStore.getState();
    const screenPoint = { x: e.clientX, y: e.clientY };

    // Pan with middle-click or space held
    if (e.button === 1 || spaceHeldRef.current) {
      isPanningRef.current = true;
      lastPanPointRef.current = screenPoint;
      if (canvasRef.current) canvasRef.current.style.cursor = "grabbing";
      e.preventDefault();
      return;
    }

    // Hand tool
    if (store.activeTool === "hand") {
      isPanningRef.current = true;
      lastPanPointRef.current = screenPoint;
      if (canvasRef.current) canvasRef.current.style.cursor = "grabbing";
      return;
    }

    const canvasPoint = screenToCanvas(screenPoint, store.camera);
    const toolHandler = tools[store.activeTool];
    if (toolHandler) {
      toolHandler.onPointerDown(canvasPoint, e.nativeEvent);
    }

    // Capture pointer for smooth drawing
    canvasRef.current?.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const store = useCanvasStore.getState();

    if (isPanningRef.current) {
      const dx = e.clientX - lastPanPointRef.current.x;
      const dy = e.clientY - lastPanPointRef.current.y;
      store.panCamera(dx, dy);
      lastPanPointRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const canvasPoint = screenToCanvas(
      { x: e.clientX, y: e.clientY },
      store.camera
    );
    const toolHandler = tools[store.activeTool];
    if (toolHandler) {
      toolHandler.onPointerMove(canvasPoint, e.nativeEvent);
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const store = useCanvasStore.getState();

    if (isPanningRef.current) {
      isPanningRef.current = false;
      const cursor = spaceHeldRef.current
        ? "grab"
        : store.activeTool === "hand"
        ? "grab"
        : TOOL_CURSORS[store.activeTool] || "default";
      if (canvasRef.current) canvasRef.current.style.cursor = cursor;
      return;
    }

    const canvasPoint = screenToCanvas(
      { x: e.clientX, y: e.clientY },
      store.camera
    );
    const toolHandler = tools[store.activeTool];
    if (toolHandler) {
      toolHandler.onPointerUp(canvasPoint, e.nativeEvent);
    }

    canvasRef.current?.releasePointerCapture(e.pointerId);
  }

  // Wheel zoom (registered in useEffect for passive: false)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      const store = useCanvasStore.getState();
      store.zoomCamera(e.deltaY, { x: e.clientX, y: e.clientY });
    }

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, []);

  // Drag and drop images
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const store = useCanvasStore.getState();
    const dropPoint = screenToCanvas(
      { x: e.clientX, y: e.clientY },
      store.camera
    );

    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        handleImageFile(file, dropPoint);
      }
    }
  }

  // Text editing overlay handlers
  function handleTextBlur(value: string) {
    if (!textEditing) return;
    const store = useCanvasStore.getState();
    if (value.trim() === "") {
      store.deleteElement(textEditing.id);
    } else {
      store.updateElement(textEditing.id, { text: value });
    }
    store.setIsEditingText(false);
    setTextEditing(null);
  }

  // Update cursor when tool changes
  useEffect(() => {
    const unsub = useCanvasStore.subscribe(
      (s) => s.activeTool,
      (tool) => {
        if (canvasRef.current && !isPanningRef.current && !spaceHeldRef.current) {
          canvasRef.current.style.cursor = TOOL_CURSORS[tool] || "default";
        }
      }
    );
    return unsub;
  }, []);

  // Set initial cursor
  useEffect(() => {
    if (canvasRef.current) {
      const tool = useCanvasStore.getState().activeTool;
      canvasRef.current.style.cursor = TOOL_CURSORS[tool] || "default";
    }
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Text editing overlay */}
      {textEditing && (
        <textarea
          autoFocus
          className="fixed z-40 border-2 border-blue-500 rounded px-1 outline-none resize-none bg-transparent"
          style={{
            left: textEditing.x,
            top: textEditing.y,
            fontSize: 24 * useCanvasStore.getState().camera.zoom,
            fontFamily: "sans-serif",
            color: useCanvasStore.getState().strokeStyle.strokeColor,
            minWidth: 100,
            minHeight: 36,
          }}
          onBlur={(e) => handleTextBlur(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleTextBlur((e.target as HTMLTextAreaElement).value);
            }
            if (e.key === "Escape") {
              handleTextBlur("");
            }
          }}
        />
      )}

      {/* Zoom indicator */}
      <ZoomIndicator />
    </>
  );
}

function ZoomIndicator() {
  const camera = useCanvasStore((s) => s.camera);
  const setCamera = useCanvasStore((s) => s.setCamera);

  return (
    <button
      onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
      className="fixed bottom-4 right-4 bg-white rounded-lg shadow-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 z-50 transition-colors"
      title="Reset view (Ctrl+0)"
    >
      {Math.round(camera.zoom * 100)}%
    </button>
  );
}
