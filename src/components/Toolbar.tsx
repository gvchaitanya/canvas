"use client";

import { useRef } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { ToolType } from "@/types/canvas";
import { handleImageFile } from "@/tools/imageTool";
import { exportCanvasToPng } from "@/engine/renderer";
import ColorPicker from "./ColorPicker";
import {
  MousePointer2,
  Hand,
  Pencil,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Type,
  ImageIcon,
  Trash2,
  XCircle,
  Download,
} from "lucide-react";

const TOOLS: { type: ToolType; icon: React.ElementType; label: string; shortcut: string }[] = [
  { type: "select", icon: MousePointer2, label: "Select", shortcut: "V" },
  { type: "hand", icon: Hand, label: "Hand", shortcut: "H" },
  { type: "draw", icon: Pencil, label: "Draw", shortcut: "D" },
  { type: "rectangle", icon: Square, label: "Rectangle", shortcut: "R" },
  { type: "circle", icon: Circle, label: "Circle", shortcut: "O" },
  { type: "line", icon: Minus, label: "Line", shortcut: "L" },
  { type: "arrow", icon: ArrowUpRight, label: "Arrow", shortcut: "A" },
  { type: "text", icon: Type, label: "Text", shortcut: "T" },
  { type: "image", icon: ImageIcon, label: "Image", shortcut: "I" },
];

const STROKE_WIDTHS = [1, 2, 4, 8];

export default function Toolbar() {
  const activeTool = useCanvasStore((s) => s.activeTool);
  const setActiveTool = useCanvasStore((s) => s.setActiveTool);
  const strokeStyle = useCanvasStore((s) => s.strokeStyle);
  const setStrokeColor = useCanvasStore((s) => s.setStrokeColor);
  const setFillColor = useCanvasStore((s) => s.setFillColor);
  const setStrokeWidth = useCanvasStore((s) => s.setStrokeWidth);
  const selectedElementId = useCanvasStore((s) => s.selectedElementId);
  const deleteElement = useCanvasStore((s) => s.deleteElement);
  const clearCanvas = useCanvasStore((s) => s.clearCanvas);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleToolClick(tool: ToolType) {
    if (tool === "image") {
      fileInputRef.current?.click();
      return;
    }
    setActiveTool(tool);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleImageFile(file);
    }
    e.target.value = "";
  }

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 bg-white rounded-xl shadow-lg border border-gray-200 px-2 py-1.5">
      {/* Tool buttons */}
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.type;
        return (
          <button
            key={tool.type}
            onClick={() => handleToolClick(tool.type)}
            className={`p-2 rounded-lg transition-colors ${
              isActive
                ? "bg-blue-100 text-blue-600"
                : "text-gray-600 hover:bg-gray-100"
            }`}
            title={`${tool.label} (${tool.shortcut})`}
          >
            <Icon size={18} />
          </button>
        );
      })}

      {/* Divider */}
      <div className="w-px h-6 bg-gray-200 mx-1" />

      {/* Colors */}
      <ColorPicker
        color={strokeStyle.strokeColor}
        onChange={setStrokeColor}
        label="Stroke"
      />
      <ColorPicker
        color={strokeStyle.fillColor}
        onChange={setFillColor}
        label="Fill"
      />

      {/* Divider */}
      <div className="w-px h-6 bg-gray-200 mx-1" />

      {/* Stroke width */}
      <div className="flex items-center gap-0.5">
        {STROKE_WIDTHS.map((w) => (
          <button
            key={w}
            onClick={() => setStrokeWidth(w)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
              strokeStyle.strokeWidth === w
                ? "bg-blue-100"
                : "hover:bg-gray-100"
            }`}
            title={`Width ${w}`}
          >
            <div
              className="rounded-full bg-gray-700"
              style={{ width: Math.min(w * 2 + 2, 14), height: Math.min(w * 2 + 2, 14) }}
            />
          </button>
        ))}
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-gray-200 mx-1" />

      {/* Delete selected */}
      <button
        onClick={() => {
          if (selectedElementId) deleteElement(selectedElementId);
        }}
        disabled={!selectedElementId}
        className={`p-2 rounded-lg transition-colors ${
          selectedElementId
            ? "text-red-500 hover:bg-red-50"
            : "text-gray-300 cursor-not-allowed"
        }`}
        title="Delete selected (Del)"
      >
        <Trash2 size={18} />
      </button>

      {/* Export PNG */}
      <button
        onClick={() => {
          const elements = useCanvasStore.getState().elements;
          if (elements.length === 0) return;
          exportCanvasToPng(elements);
        }}
        className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        title="Export as PNG"
      >
        <Download size={18} />
      </button>

      {/* Clear canvas */}
      <button
        onClick={() => {
          if (window.confirm("Clear the entire canvas?")) {
            clearCanvas();
          }
        }}
        className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        title="Clear canvas"
      >
        <XCircle size={18} />
      </button>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
