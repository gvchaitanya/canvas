export interface Point {
  x: number;
  y: number;
}

export interface StrokeStyle {
  strokeColor: string;
  strokeWidth: number;
  fillColor: string;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export type ElementType =
  | "freehand"
  | "rectangle"
  | "circle"
  | "line"
  | "arrow"
  | "text"
  | "image";

interface BaseElement {
  id: string;
  type: ElementType;
  position: Point;
  style: StrokeStyle;
  createdAt: number;
}

export interface FreehandElement extends BaseElement {
  type: "freehand";
  points: number[][];
}

export interface RectangleElement extends BaseElement {
  type: "rectangle";
  width: number;
  height: number;
}

export interface CircleElement extends BaseElement {
  type: "circle";
  radiusX: number;
  radiusY: number;
}

export interface LineElement extends BaseElement {
  type: "line";
  endPoint: Point;
}

export interface ArrowElement extends BaseElement {
  type: "arrow";
  endPoint: Point;
  headSize: number;
}

export interface TextElement extends BaseElement {
  type: "text";
  text: string;
  fontSize: number;
  fontFamily: string;
}

export interface ImageElement extends BaseElement {
  type: "image";
  src: string;
  width: number;
  height: number;
}

export type CanvasElement =
  | FreehandElement
  | RectangleElement
  | CircleElement
  | LineElement
  | ArrowElement
  | TextElement
  | ImageElement;

export type ToolType =
  | "select"
  | "hand"
  | "draw"
  | "rectangle"
  | "circle"
  | "line"
  | "arrow"
  | "text"
  | "image";
