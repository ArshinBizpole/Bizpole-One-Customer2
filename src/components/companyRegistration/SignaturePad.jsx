// Drawn signature on a <canvas>: finger, stylus and mouse (Pointer Events), Clear, PNG export.
// No dependency: strokes are kept as points in a fixed 9:4 coordinate space, so the drawing
// survives a resize / rotation and the PNG is rendered fresh at export time (black ink on a
// transparent background, cropped to the ink, ≤ 200 KB).
//
// Drawing itself cannot be done with a keyboard; everything around it (Clear, the checkbox,
// the Sign button) can. The canvas is labelled for screen readers and says whether it has ink.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { btnSecondary } from "./CregUi";

const VIEW_W = 900; // logical drawing space (9:4: tall enough to sign on a 375 px phone)
const VIEW_H = 400;
const MIN_POINTS_FOR_INK = 6; // a tap is not a signature
export const SIGNATURE_MAX_BYTES = 200 * 1024;

/** Decoded byte size of a base64 data URL. */
const dataUrlBytes = (url) => {
  const b64 = String(url).split(",")[1] || "";
  const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
};

function drawStrokes(ctx, strokes, scale, offsetX = 0, offsetY = 0, lineWidth = 3) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#111827";
  ctx.fillStyle = "#111827";
  ctx.lineWidth = lineWidth * scale;
  strokes.forEach((pts) => {
    if (!pts.length) return;
    const X = (p) => (p[0] - offsetX) * scale;
    const Y = (p) => (p[1] - offsetY) * scale;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(X(pts[0]), Y(pts[0]), (lineWidth * scale) / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(X(pts[0]), Y(pts[0]));
    // Quadratic curves through the midpoints: smooth without a smoothing library.
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(X(pts[i]), Y(pts[i]), (mx - offsetX) * scale, (my - offsetY) * scale);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(X(last), Y(last));
    ctx.stroke();
  });
}

/**
 * @param onChange (hasInk:boolean) => void
 * @param disabled stops drawing (e.g. while signing)
 * @param label    accessible name
 * Ref: { clear(), isEmpty(), toPng() → data URL (throws if empty or too large) }
 */
const SignaturePad = forwardRef(function SignaturePad({ onChange, disabled = false, label = "Signature box", describedBy }, ref) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const activeRef = useRef(null); // { id, points }
  const [hasInk, setHasInk] = useState(false);
  // Any stroke at all hides "Sign here" at once (hasInk only turns on when a stroke ends).
  const [started, setStarted] = useState(false);

  const pointCount = () => strokesRef.current.reduce((n, s) => n + s.length, 0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStrokes(ctx, strokesRef.current, canvas.width / VIEW_W);
  }, []);

  // Size the backing store to the box × devicePixelRatio, keep 9:4.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const fit = () => {
      const w = Math.max(200, Math.round(wrap.clientWidth));
      const h = Math.round((w * VIEW_H) / VIEW_W);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      redraw();
    };
    fit();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", fit);
      return () => window.removeEventListener("resize", fit);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [redraw]);

  const report = useCallback(() => {
    const ink = pointCount() >= MIN_POINTS_FOR_INK;
    setHasInk(ink);
    onChange?.(ink);
  }, [onChange]);

  const toView = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    return [Math.max(0, Math.min(VIEW_W, x)), Math.max(0, Math.min(VIEW_H, y))];
  };

  const onPointerDown = (e) => {
    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (activeRef.current) return; // second finger: ignore
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    const points = [toView(e)];
    activeRef.current = { id: e.pointerId, points };
    strokesRef.current = [...strokesRef.current, points];
    setStarted(true);
    redraw();
  };

  const onPointerMove = (e) => {
    const a = activeRef.current;
    if (!a || a.id !== e.pointerId) return;
    e.preventDefault();
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
    (events.length ? events : [e]).forEach((ev) => {
      const p = toView(ev);
      const last = a.points[a.points.length - 1];
      if (!last || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 1.5) a.points.push(p);
    });
    redraw();
  };

  const endStroke = (e) => {
    const a = activeRef.current;
    if (!a || a.id !== e.pointerId) return;
    activeRef.current = null;
    canvasRef.current?.releasePointerCapture?.(e.pointerId);
    report();
  };

  const clear = useCallback(() => {
    strokesRef.current = [];
    activeRef.current = null;
    setStarted(false);
    redraw();
    report();
  }, [redraw, report]);

  useImperativeHandle(
    ref,
    () => ({
      clear,
      isEmpty: () => pointCount() < MIN_POINTS_FOR_INK,
      /** PNG data URL cropped to the ink; shrinks until it is ≤ 200 KB. */
      toPng() {
        const strokes = strokesRef.current;
        if (pointCount() < MIN_POINTS_FOR_INK) throw new Error("EMPTY");
        let minX = VIEW_W, minY = VIEW_H, maxX = 0, maxY = 0;
        strokes.forEach((s) =>
          s.forEach(([x, y]) => {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }),
        );
        const pad = 12;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(VIEW_W, maxX + pad);
        maxY = Math.min(VIEW_H, maxY + pad);
        const w = Math.max(1, maxX - minX);
        const h = Math.max(1, maxY - minY);
        for (const scale of [1, 0.75, 0.5]) {
          const out = document.createElement("canvas");
          out.width = Math.max(1, Math.round(w * scale));
          out.height = Math.max(1, Math.round(h * scale));
          drawStrokes(out.getContext("2d"), strokes, scale, minX, minY);
          const url = out.toDataURL("image/png");
          if (dataUrlBytes(url) <= SIGNATURE_MAX_BYTES && url.length <= SIGNATURE_MAX_BYTES * 1.4) return url;
        }
        throw new Error("TOO_LARGE");
      },
    }),
    [clear],
  );

  return (
    <div className="max-w-[640px]">
      <div
        ref={wrapRef}
        className={`relative w-full overflow-hidden rounded-xl border-2 border-dashed bg-white ${
          disabled ? "border-gray-200 opacity-70" : "border-gray-300"
        }`}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${label}. ${hasInk ? "A signature is drawn." : "Empty."} Draw with your finger, a stylus or the mouse.`}
          aria-describedby={describedBy}
          className="block cursor-crosshair touch-none select-none"
          style={{ touchAction: "none" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          onLostPointerCapture={endStroke}
          onContextMenu={(e) => e.preventDefault()}
        />
        {/* Baseline + hint, purely visual */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-[22%] border-b border-gray-300" />
        {!hasInk && !started && (
          <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[14px] text-gray-400">
            Sign here
          </p>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[12px] text-gray-500">Use your finger on a phone, or the mouse on a computer.</p>
        <button type="button" className={btnSecondary} onClick={clear} disabled={disabled || (!hasInk && !started)}>
          <Eraser className="h-4 w-4" aria-hidden="true" />
          Clear
        </button>
      </div>
    </div>
  );
});

export default SignaturePad;
