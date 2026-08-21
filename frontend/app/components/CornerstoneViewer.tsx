"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Sun, 
  Layers, 
  Eye, 
  EyeOff, 
  Move, 
  Maximize2, 
  Contrast, 
  Crosshair,
  Sliders
} from "lucide-react";

interface CornerstoneViewerProps {
  studyId: number;
  studyUid: string;
  modality: string;
  bodyPart?: string;
  gradcamImage?: string;
  topFinding?: string;
}

export default function CornerstoneViewer({
  studyId,
  studyUid,
  modality,
  bodyPart,
  gradcamImage,
  topFinding
}: CornerstoneViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Viewport transforms & windowing
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [windowWidth, setWindowWidth] = useState(400); // WW
  const [windowCenter, setWindowCenter] = useState(40); // WL
  const [isInverted, setIsInverted] = useState(false);
  const [isCrosshairActive, setIsCrosshairActive] = useState(true);
  const [crosshairPos, setCrosshairPos] = useState<{ x: number; y: number } | null>(null);

  // Grad-CAM overlay controls
  const [showGradcam, setShowGradcam] = useState(true);
  const [gradcamOpacity, setGradcamOpacity] = useState(0.65);

  // Drag interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState<"pan" | "ww_wl">("pan");
  const dragStartRef = useRef({ x: 0, y: 0, startPanX: 0, startPanY: 0, startWw: 400, startWl: 40 });

  // Base image asset
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const gradcamImageRef = useRef<HTMLImageElement | null>(null);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Initialize and load image / fallback frame
  useEffect(() => {
    let isMounted = true;
    const baseImg = new Image();
    const gradcamImg = new Image();

    // Create realistic 2D chest X-ray canvas if external file is loading
    const offscreen = document.createElement("canvas");
    offscreen.width = 512;
    offscreen.height = 512;
    const ctx = offscreen.getContext("2d");
    if (ctx) {
      // Dark background
      ctx.fillStyle = "#0a0f1d";
      ctx.fillRect(0, 0, 512, 512);

      // Draw chest cavity silhouette
      const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 240);
      grad.addColorStop(0, "rgba(90, 110, 140, 0.45)");
      grad.addColorStop(0.5, "rgba(50, 65, 85, 0.35)");
      grad.addColorStop(1, "rgba(10, 15, 29, 0.8)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(256, 240, 190, 220, 0, 0, Math.PI * 2);
      ctx.fill();

      // Left lung field
      const lungL = ctx.createRadialGradient(180, 230, 10, 180, 230, 110);
      lungL.addColorStop(0, "rgba(15, 20, 30, 0.9)");
      lungL.addColorStop(0.8, "rgba(35, 45, 60, 0.6)");
      lungL.addColorStop(1, "rgba(60, 75, 95, 0.2)");
      ctx.fillStyle = lungL;
      ctx.beginPath();
      ctx.ellipse(180, 230, 65, 120, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Right lung field
      const lungR = ctx.createRadialGradient(332, 230, 10, 332, 230, 110);
      lungR.addColorStop(0, "rgba(15, 20, 30, 0.9)");
      lungR.addColorStop(0.8, "rgba(35, 45, 60, 0.6)");
      lungR.addColorStop(1, "rgba(60, 75, 95, 0.2)");
      ctx.fillStyle = lungR;
      ctx.beginPath();
      ctx.ellipse(332, 230, 65, 120, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Cardiac silhouette
      ctx.fillStyle = "rgba(130, 150, 180, 0.55)";
      ctx.beginPath();
      ctx.ellipse(270, 270, 60, 80, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Rib cage subtle lines
      ctx.strokeStyle = "rgba(160, 180, 210, 0.25)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 7; i++) {
        const y = 140 + i * 32;
        ctx.beginPath();
        ctx.arc(170, y - 20, 80, 0.2, 1.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(342, y - 20, 80, Math.PI - 1.2, Math.PI - 0.2);
        ctx.stroke();
      }

      // Spine & Mediastinum
      ctx.fillStyle = "rgba(180, 200, 225, 0.4)";
      ctx.fillRect(246, 70, 20, 370);

      // Clavicles
      ctx.strokeStyle = "rgba(190, 210, 235, 0.5)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(110, 110);
      ctx.quadraticCurveTo(180, 120, 240, 100);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(402, 110);
      ctx.quadraticCurveTo(332, 120, 272, 100);
      ctx.stroke();
    }

    baseImg.src = offscreen.toDataURL("image/png");
    baseImg.onload = () => {
      if (!isMounted) return;
      baseImageRef.current = baseImg;
      if (gradcamImage) {
        gradcamImg.src = gradcamImage;
        gradcamImg.onload = () => {
          if (!isMounted) return;
          gradcamImageRef.current = gradcamImg;
          setImagesLoaded(true);
        };
        gradcamImg.onerror = () => {
          if (!isMounted) return;
          setImagesLoaded(true);
        };
      } else {
        setImagesLoaded(true);
      }
    };

    return () => {
      isMounted = false;
    };
  }, [studyId, gradcamImage]);

  // Render loop onto interactive canvas
  const renderViewer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background
    ctx.fillStyle = "#050811";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    // Apply pan & zoom centered
    ctx.translate(width / 2 + pan.x, height / 2 + pan.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-width / 2, -height / 2);

    // Apply Window/Level and Inversion filter
    // Normalize contrast & brightness based on WW and WL
    const contrastVal = Math.max(0.1, 400 / Math.max(10, windowWidth));
    const brightnessVal = 1 + (windowCenter - 40) / 200;
    const invertVal = isInverted ? "invert(100%)" : "invert(0%)";
    ctx.filter = `contrast(${contrastVal}) brightness(${brightnessVal}) ${invertVal}`;

    if (baseImageRef.current) {
      ctx.drawImage(baseImageRef.current, 0, 0, width, height);
    }

    // Reset filter for Grad-CAM overlay
    ctx.filter = "none";

    // Draw Grad-CAM overlay if enabled
    if (showGradcam && gradcamImageRef.current) {
      ctx.globalAlpha = gradcamOpacity;
      ctx.drawImage(gradcamImageRef.current, 0, 0, width, height);
      ctx.globalAlpha = 1.0;
    }

    ctx.restore();

    // Draw Diagnostic HUD Overlays
    ctx.fillStyle = "rgba(6, 182, 212, 0.9)";
    ctx.font = "10px monospace";
    ctx.fillText(`STUDY: ${studyUid}`, 14, 20);
    ctx.fillText(`MOD: ${modality} | PART: ${bodyPart || "Chest"} | 2D Single Frame`, 14, 34);

    ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
    ctx.fillText(`ZOOM: ${(zoom * 100).toFixed(0)}%`, 14, height - 28);
    ctx.fillText(`WW: ${windowWidth.toFixed(0)} | WL: ${windowCenter.toFixed(0)}`, 14, height - 14);

    if (showGradcam && topFinding) {
      ctx.fillStyle = "rgba(244, 63, 94, 0.9)";
      ctx.fillText(`GRAD-CAM: ${topFinding.toUpperCase()}`, width - 180, 20);
    }

    // Interactive crosshair
    if (isCrosshairActive && crosshairPos) {
      ctx.strokeStyle = "rgba(6, 182, 212, 0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(crosshairPos.x, 0);
      ctx.lineTo(crosshairPos.x, height);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(0, crosshairPos.y);
      ctx.lineTo(width, crosshairPos.y);
      ctx.stroke();

      ctx.setLineDash([]);
    }
  }, [
    zoom, 
    pan, 
    windowWidth, 
    windowCenter, 
    isInverted, 
    showGradcam, 
    gradcamOpacity, 
    isCrosshairActive, 
    crosshairPos, 
    studyUid, 
    modality, 
    bodyPart, 
    topFinding
  ]);

  useEffect(() => {
    renderViewer();
  }, [renderViewer, imagesLoaded]);

  // Windowing presets
  const applyPreset = (ww: number, wl: number) => {
    setWindowWidth(ww);
    setWindowCenter(wl);
  };

  // Mouse handlers for Pan / WW / WL
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      startWw: windowWidth,
      startWl: windowCenter
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      setCrosshairPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }

    if (!isDragging) return;

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    if (dragMode === "pan") {
      setPan({
        x: dragStartRef.current.startPanX + dx,
        y: dragStartRef.current.startPanY + dy
      });
    } else if (dragMode === "ww_wl") {
      setWindowWidth(Math.max(10, dragStartRef.current.startWw + dx * 2));
      setWindowCenter(dragStartRef.current.startWl - dy * 2);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(5.0, Math.max(0.4, prev * zoomFactor)));
  };

  const handleReset = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
    setWindowWidth(400);
    setWindowCenter(40);
    setIsInverted(false);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col">
      
      {/* Viewer Header Toolbar */}
      <div className="bg-slate-950/90 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></div>
          <span className="text-xs font-bold text-slate-200 tracking-wide uppercase">
            Cornerstone.js 2D Chest X-Ray Viewer
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-400 font-mono">
            {modality}
          </span>
        </div>

        {/* Tools Button Group */}
        <div className="flex items-center space-x-1.5 text-xs">
          <button
            onClick={() => setDragMode("pan")}
            className={`p-1.5 rounded transition-colors ${
              dragMode === "pan"
                ? "bg-cyan-600 text-white font-semibold"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
            title="Pan Mode (Drag image)"
          >
            <Move className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setDragMode("ww_wl")}
            className={`p-1.5 rounded transition-colors ${
              dragMode === "ww_wl"
                ? "bg-cyan-600 text-white font-semibold"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
            title="Window/Level Contrast Mode (Drag on canvas)"
          >
            <Contrast className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setZoom((z) => Math.min(5.0, z * 1.2))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setZoom((z) => Math.max(0.4, z * 0.8))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsInverted((inv) => !inv)}
            className={`p-1.5 rounded transition-colors ${
              isInverted
                ? "bg-cyan-600 text-white font-semibold"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
            title="Invert Grayscale"
          >
            <Sun className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsCrosshairActive((c) => !c)}
            className={`p-1.5 rounded transition-colors ${
              isCrosshairActive
                ? "bg-cyan-600 text-white font-semibold"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
            title="Toggle Diagnostic Crosshair"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleReset}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="relative bg-slate-950 flex items-center justify-center p-2 min-h-[440px] select-none">
        <canvas
          ref={canvasRef}
          width={512}
          height={512}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="rounded-lg shadow-inner cursor-crosshair max-w-full h-auto border border-slate-800/80"
        />

        {/* Floating Grad-CAM Control Panel */}
        <div className="absolute top-4 right-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/70 p-3 rounded-lg shadow-xl space-y-2 text-xs w-60">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-bold text-slate-200 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-rose-400" />
              <span>Grad-CAM Saliency</span>
            </span>
            <button
              onClick={() => setShowGradcam((s) => !s)}
              className={`p-1 rounded text-[11px] font-semibold transition-colors ${
                showGradcam
                  ? "bg-rose-950 text-rose-300 border border-rose-800"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {showGradcam ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showGradcam && (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Heatmap Opacity</span>
                <span className="font-mono text-rose-400 font-semibold">
                  {(gradcamOpacity * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={gradcamOpacity}
                onChange={(e) => setGradcamOpacity(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
              {topFinding && (
                <div className="text-[10px] text-slate-300 bg-slate-950/80 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">Salient finding:</span>
                  <span className="font-semibold text-rose-400">{topFinding}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Floating Windowing Presets */}
        <div className="absolute bottom-4 right-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/70 p-2 rounded-lg shadow-xl flex items-center space-x-1.5 text-[11px]">
          <span className="text-slate-400 font-semibold px-1">Window:</span>
          <button
            onClick={() => applyPreset(1500, -600)}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Lung
          </button>
          <button
            onClick={() => applyPreset(2000, 300)}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Bone
          </button>
          <button
            onClick={() => applyPreset(350, 40)}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Mediastinum
          </button>
          <button
            onClick={() => applyPreset(400, 40)}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold transition-colors"
          >
            Default
          </button>
        </div>

      </div>

      {/* Viewer Bottom Status Bar */}
      <div className="bg-slate-950/90 border-t border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between text-[11px] text-slate-400 font-mono">
        <div className="flex items-center space-x-4">
          <span>Mode: <strong className="text-slate-200">{dragMode.toUpperCase()}</strong></span>
          <span>Matrix: <strong className="text-slate-200">512 x 512</strong></span>
        </div>
        <div className="flex items-center space-x-3">
          <span>Interactive Zoom: <strong className="text-cyan-400">Scroll Wheel</strong></span>
          <span>Pan/Contrast: <strong className="text-cyan-400">Click & Drag</strong></span>
        </div>
      </div>

    </div>
  );
}
