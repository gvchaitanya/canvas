"use client";

import { useState, useRef, useEffect } from "react";

const PRESET_COLORS = [
  "#000000", "#ffffff", "#6b7280", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#3b82f6",
  "#8b5cf6", "#ec4899", "#06b6d4", "transparent",
];

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label: string;
}

export default function ColorPicker({ color, onChange, label }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg hover:bg-gray-100 transition-colors"
        title={label}
      >
        <div
          className="w-5 h-5 rounded border border-gray-300 shrink-0"
          style={{
            backgroundColor: color === "transparent" ? undefined : color,
            backgroundImage:
              color === "transparent"
                ? "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)"
                : undefined,
            backgroundSize: "6px 6px",
            backgroundPosition: "0 0, 0 3px, 3px -3px, -3px 0px",
          }}
        />
        <span className="text-xs text-gray-500">{label}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 p-2 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
          <div className="grid grid-cols-4 gap-1.5 mb-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  onChange(c);
                  setIsOpen(false);
                }}
                className={`w-6 h-6 rounded border transition-transform hover:scale-110 ${
                  color === c
                    ? "border-blue-500 ring-2 ring-blue-200"
                    : "border-gray-300"
                }`}
                style={{
                  backgroundColor: c === "transparent" ? undefined : c,
                  backgroundImage:
                    c === "transparent"
                      ? "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)"
                      : undefined,
                  backgroundSize: "6px 6px",
                  backgroundPosition: "0 0, 0 3px, 3px -3px, -3px 0px",
                }}
                title={c === "transparent" ? "Transparent" : c}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
            <span className="text-xs text-gray-400">Custom</span>
            <input
              type="color"
              value={color === "transparent" ? "#ffffff" : color}
              onChange={(e) => {
                onChange(e.target.value);
                setIsOpen(false);
              }}
              className="w-6 h-6 cursor-pointer border-0 p-0 rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
}
