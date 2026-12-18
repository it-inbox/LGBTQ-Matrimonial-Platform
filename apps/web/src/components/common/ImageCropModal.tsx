import React, { useState, useRef, useEffect } from "react";
import { X, ZoomIn, ZoomOut, Check } from "lucide-react";

interface ImageCropModalProps {
  imageSrc: string;
  onCancel: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
}

const CROP_WIDTH = 300;
const CROP_HEIGHT = 400; // 3:4 aspect ratio
const OUTPUT_WIDTH = 900;
const OUTPUT_HEIGHT = 1200;

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  imageSrc,
  onCancel,
  onCropComplete,
}) => {
  const [zoom, setZoom] = useState(1);
  const [minZoom, setMinZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const dragStart = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ width: img.width, height: img.height });
      const scaleX = CROP_WIDTH / img.width;
      const scaleY = CROP_HEIGHT / img.height;
      const initialScale = Math.max(scaleX, scaleY);
      setMinZoom(initialScale);
      setZoom(initialScale);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const clampOffset = (x: number, y: number, currentZoom: number) => {
    const scaledW = imgSize.width * currentZoom;
    const scaledH = imgSize.height * currentZoom;
    const maxX = Math.max(0, (scaledW - CROP_WIDTH) / 2);
    const maxY = Math.max(0, (scaledH - CROP_HEIGHT) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const next = clampOffset(
      e.clientX - dragStart.current.x,
      e.clientY - dragStart.current.y,
      zoom
    );
    setOffset(next);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(minZoom, Math.min(minZoom * 3, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleSave = () => {
    const img = imgRef.current;
    if (!img) return;

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_WIDTH;
    canvas.height = OUTPUT_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ratio = OUTPUT_WIDTH / CROP_WIDTH;
    const drawW = img.width * zoom * ratio;
    const drawH = img.height * zoom * ratio;
    const drawX = (OUTPUT_WIDTH - drawW) / 2 + offset.x * ratio;
    const drawY = (OUTPUT_HEIGHT - drawH) / 2 + offset.y * ratio;

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    onCropComplete(canvas.toDataURL("image/jpeg", 0.88));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Crop Photo (3:4)</h3>
            <p className="text-xs text-slate-500">Drag to reposition and zoom to fit</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-4 bg-slate-50">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: CROP_WIDTH, height: CROP_HEIGHT }}
            className="relative overflow-hidden rounded-xl bg-slate-900 border-2 border-brand-500 cursor-grab active:cursor-grabbing select-none touch-none"
          >
            {imgSize.width > 0 && (
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  width: imgSize.width * zoom,
                  height: imgSize.height * zoom,
                  maxWidth: "none",
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />
            )}
          </div>

          <div className="flex items-center gap-3 w-full max-w-[300px]">
            <ZoomOut className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              type="range"
              min={minZoom}
              max={minZoom * 3}
              step={0.01}
              value={zoom}
              onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
              className="w-full accent-brand-600 cursor-pointer"
            />
            <ZoomIn className="w-4 h-4 text-slate-500 shrink-0" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Crop & Save</span>
          </button>
        </div>
      </div>
    </div>
  );
};
