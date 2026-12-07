"use client";

import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";

/**
 * הורדה + שליחה של העותק הסופי.
 *
 * "שליחה" פותחת את תפריט השיתוף של הטלפון (Web Share API) עם קובץ
 * ה-PDF עצמו מצורף — וואטסאפ, מייל, הודעות וכו'. לא שולחים קישור:
 * הקישור האישי מכיל את טוקן ההזמנה, והעברה שלו היא העברת גישה.
 *
 * הקובץ נטען מראש ברקע. ב-iOS קריאה ל-navigator.share חייבת לקרות
 * מיד בתוך הלחיצה; אם היינו מורידים את הקובץ רק אחרי הלחיצה, Safari
 * היה חוסם את תפריט השיתוף. בדפדפן בלי שיתוף קבצים (רוב המחשבים)
 * כפתור השליחה פשוט מוריד את הקובץ.
 */
export function DownloadShare({ url, fileName }: { url: string; fileName: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(url, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (cancelled) return;
        const f = new File([blob], fileName, { type: "application/pdf" });
        setFile(f);
        setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [f] }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [url, fileName]);

  async function share() {
    setMsg("");
    if (file && canShare) {
      try {
        await navigator.share({ files: [file], title: "הסכם עבודה חתום" });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    // אין שיתוף קבצים — הורדה, כדי שאפשר יהיה לצרף ידנית.
    const a = document.createElement("a");
    a.href = file ? URL.createObjectURL(file) : url;
    a.download = fileName;
    a.click();
    setMsg("שיתוף ישיר לא נתמך בדפדפן הזה — הקובץ הורד, ואפשר לצרף אותו להודעה או למייל.");
  }

  const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-lg px-5 font-bold";
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <a href={url} download={fileName} className={`${btn} bg-brand-800 text-white hover:bg-brand-700`}>
          <Download className="h-5 w-5" aria-hidden="true" /> הורדת העותק החתום (PDF)
        </a>
        <button type="button" onClick={share} className={`${btn} border border-ink-300 bg-white text-ink-800 hover:border-brand-300`}>
          <Share2 className="h-5 w-5" aria-hidden="true" /> שליחה
        </button>
      </div>
      {msg && <p role="status" className="text-sm text-ink-600">{msg}</p>}
    </div>
  );
}
