"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Type } from "lucide-react";

/**
 * שדה חתימה — ציור באצבע או בעכבר.
 *
 * · Pointer Events מאחדים מגע, עכבר ועט; touch-action:none מונע מהדף
 *   לגלול באייפון בזמן שמציירים.
 * · הקנבס מוכפל ב-devicePixelRatio, אחרת החתימה מטושטשת ברטינה.
 * · נגישות: ציור אינו אפשרי במקלדת, ולכן יש חלופה — "חתימה מהשם",
 *   שמציירת את השם המלא כחתימה. זו החלופה המקובלת ל-WCAG 2.1.1.
 * · שינוי רוחב (סיבוב מסך) מוחק את הציור, כי מתיחה שלו מעוותת אותו.
 *   החותם מקבל הודעה ומצייר שוב.
 */

interface Props {
  onChange: (dataUrl: string | null) => void;
  nameForTyped: string;
  describedBy?: string;
  disabled?: boolean;
}

function inkColor(el: HTMLElement) {
  // צבע הטקסט המחושב של הקנבס (text-ink-900) — טוקן, לא ערך קשיח.
  return getComputedStyle(el).color;
}

export function SignaturePad({ onChange, nameForTyped, describedBy, disabled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef(0);
  const [hasInk, setHasInk] = useState(false);
  const [notice, setNotice] = useState("");

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = inkColor(canvas);
    ctx.fillStyle = inkColor(canvas);
  }, []);

  useEffect(() => {
    setup();
    const canvas = canvasRef.current;
    if (!canvas) return;
    let width = canvas.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const w = canvas.getBoundingClientRect().width;
      if (Math.abs(w - width) < 2) return;
      width = w;
      const had = strokes.current > 0;
      setup();
      strokes.current = 0;
      setHasInk(false);
      onChange(null);
      if (had) setNotice("גודל המסך השתנה והחתימה נמחקה. נא לחתום שוב.");
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [setup, onChange]);

  const emit = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.current === 0) return;
    onChange(canvas.toDataURL("image/png"));
  }, [onChange]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, 1.2, 0, Math.PI * 2);
    ctx.fill();
    setNotice("");
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    e.preventDefault();
    const ctx = e.currentTarget.getContext("2d")!;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const rect = e.currentTarget.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    for (const ev of events) {
      const p = { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
      ctx.lineTo(p.x, p.y);
      last.current = p;
    }
    ctx.stroke();
    strokes.current += 1;
  };

  const onUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    if (strokes.current > 3) {
      setHasInk(true);
      emit();
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    strokes.current = 0;
    setHasInk(false);
    setNotice("החתימה נוקתה.");
    onChange(null);
  };

  const typed = () => {
    const canvas = canvasRef.current;
    const name = nameForTyped.trim();
    if (!canvas || !name) {
      setNotice("נא למלא קודם שם מלא.");
      return;
    }
    clear();
    const ctx = canvas.getContext("2d")!;
    const rect = canvas.getBoundingClientRect();
    const family = getComputedStyle(canvas).fontFamily;
    let size = Math.min(44, rect.height * 0.5);
    ctx.font = `italic 700 ${size}px ${family}`;
    while (ctx.measureText(name).width > rect.width * 0.85 && size > 14) {
      size -= 2;
      ctx.font = `italic 700 ${size}px ${family}`;
    }
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, rect.width / 2, rect.height / 2);
    strokes.current = 10;
    setHasInk(true);
    setNotice("נוצרה חתימה מהשם המלא.");
    emit();
  };

  return (
    <div>
      <div className="relative rounded-lg border-2 border-dashed border-ink-300 bg-white focus-within:border-brand-500">
        <canvas
          ref={canvasRef}
          className="block h-44 w-full cursor-crosshair text-ink-900 touch-none select-none rounded-lg sm:h-48"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onUp}
          role="img"
          aria-label="שדה חתימה. ציירו את החתימה באצבע או בעכבר, או השתמשו בכפתור 'חתימה מהשם'."
          aria-describedby={describedBy}
        />
        {!hasInk && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink-400">
            חתמו כאן
          </span>
        )}
        <span className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-ink-200" aria-hidden="true" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={clear}
          disabled={disabled}
          className="inline-flex h-11 items-center gap-1.5 rounded-md border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-700 hover:border-brand-300 disabled:opacity-50"
        >
          <Eraser className="h-4 w-4" aria-hidden="true" /> ניקוי
        </button>
        <button
          type="button"
          onClick={typed}
          disabled={disabled}
          className="inline-flex h-11 items-center gap-1.5 rounded-md border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-700 hover:border-brand-300 disabled:opacity-50"
        >
          <Type className="h-4 w-4" aria-hidden="true" /> חתימה מהשם
        </button>
        <span className="text-sm text-ink-600" role="status" aria-live="polite">
          {notice}
        </span>
      </div>
    </div>
  );
}
