import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  Camera,
  CanvasElement,
  StrokeStyle,
  ToolType,
} from "@/types/canvas";

interface CanvasState {
  elements: CanvasElement[];
  selectedElementId: string | null;
  camera: Camera;
  activeTool: ToolType;
  strokeStyle: StrokeStyle;
  isDrawing: boolean;
  currentElement: CanvasElement | null;
  isEditingText: boolean;

  // Element CRUD
  addElement: (element: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  setSelectedElement: (id: string | null) => void;

  // Camera
  panCamera: (dx: number, dy: number) => void;
  zoomCamera: (delta: number, center: { x: number; y: number }) => void;
  setCamera: (camera: Camera) => void;

  // Tool
  setActiveTool: (tool: ToolType) => void;
  setStrokeColor: (color: string) => void;
  setFillColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;

  // Drawing lifecycle
  startDrawing: (element: CanvasElement) => void;
  updateCurrentElement: (patch: Partial<CanvasElement>) => void;
  finishDrawing: () => void;
  cancelDrawing: () => void;

  // Text editing
  setIsEditingText: (editing: boolean) => void;

  // Persistence
  loadFromStorage: () => void;
  clearCanvas: () => void;
}

const DEFAULT_CAMERA: Camera = { x: 0, y: 0, zoom: 1 };
const DEFAULT_STYLE: StrokeStyle = {
  strokeColor: "#000000",
  strokeWidth: 2,
  fillColor: "transparent",
};

export const useCanvasStore = create<CanvasState>()(
  subscribeWithSelector((set, get) => ({
    elements: [],
    selectedElementId: null,
    camera: { ...DEFAULT_CAMERA },
    activeTool: "draw",
    strokeStyle: { ...DEFAULT_STYLE },
    isDrawing: false,
    currentElement: null,
    isEditingText: false,

    addElement: (element) =>
      set((state) => ({ elements: [...state.elements, element] })),

    updateElement: (id, patch) =>
      set((state) => ({
        elements: state.elements.map((el) =>
          el.id === id ? { ...el, ...patch } as CanvasElement : el
        ),
      })),

    deleteElement: (id) =>
      set((state) => ({
        elements: state.elements.filter((el) => el.id !== id),
        selectedElementId:
          state.selectedElementId === id ? null : state.selectedElementId,
      })),

    setSelectedElement: (id) => set({ selectedElementId: id }),

    panCamera: (dx, dy) =>
      set((state) => ({
        camera: {
          ...state.camera,
          x: state.camera.x + dx,
          y: state.camera.y + dy,
        },
      })),

    zoomCamera: (delta, center) =>
      set((state) => {
        const oldZoom = state.camera.zoom;
        const newZoom = Math.min(
          Math.max(oldZoom * (1 - delta * 0.001), 0.1),
          10
        );
        const ratio = newZoom / oldZoom;
        return {
          camera: {
            x: center.x - (center.x - state.camera.x) * ratio,
            y: center.y - (center.y - state.camera.y) * ratio,
            zoom: newZoom,
          },
        };
      }),

    setCamera: (camera) => set({ camera }),

    setActiveTool: (tool) =>
      set({ activeTool: tool, selectedElementId: null }),

    setStrokeColor: (color) =>
      set((state) => ({
        strokeStyle: { ...state.strokeStyle, strokeColor: color },
      })),

    setFillColor: (color) =>
      set((state) => ({
        strokeStyle: { ...state.strokeStyle, fillColor: color },
      })),

    setStrokeWidth: (width) =>
      set((state) => ({
        strokeStyle: { ...state.strokeStyle, strokeWidth: width },
      })),

    startDrawing: (element) =>
      set({ isDrawing: true, currentElement: element }),

    updateCurrentElement: (patch) =>
      set((state) => ({
        currentElement: state.currentElement
          ? ({ ...state.currentElement, ...patch } as CanvasElement)
          : null,
      })),

    finishDrawing: () =>
      set((state) => {
        if (!state.currentElement) return { isDrawing: false, currentElement: null };
        return {
          elements: [...state.elements, state.currentElement],
          isDrawing: false,
          currentElement: null,
        };
      }),

    cancelDrawing: () => set({ isDrawing: false, currentElement: null }),

    setIsEditingText: (editing) => set({ isEditingText: editing }),

    loadFromStorage: () => {
      try {
        const elementsJson = localStorage.getItem("canvas-elements");
        const cameraJson = localStorage.getItem("canvas-camera");
        const updates: Partial<CanvasState> = {};
        if (elementsJson) {
          updates.elements = JSON.parse(elementsJson);
        }
        if (cameraJson) {
          updates.camera = JSON.parse(cameraJson);
        }
        if (Object.keys(updates).length > 0) {
          set(updates);
        }
      } catch {
        // Corrupt data, start fresh
      }
    },

    clearCanvas: () =>
      set({
        elements: [],
        selectedElementId: null,
        camera: { ...DEFAULT_CAMERA },
        currentElement: null,
        isDrawing: false,
      }),
  }))
);
