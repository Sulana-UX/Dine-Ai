"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import QRCode from "qrcode";
import { Download, Loader2, Trash2, Sparkles, RefreshCw } from "lucide-react";
import type { RestaurantTable } from "../_services/tables.service";

interface QRCardProps {
  table: RestaurantTable;
  hotelName: string;
  onUpdate: (id: number, qrCodeUrl: string) => Promise<void>;
  onDelete: (id: number) => void;
}

const SCALE      = 3;
const QR_DISPLAY = 148;

export default function QRCard({ table, hotelName, onUpdate, onDelete }: QRCardProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(table.qrCodeUrl);
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function handleGenerate() {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_APP_URL || "https://dine-ai-sandy.vercel.app");
    const url = `${origin}/scan?table=${encodeURIComponent(table.tableNumber)}`;
    setGenerating(true);
    try {
      await onUpdate(table.id, url);
      setQrUrl(url);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownload() {
    if (!qrUrl) return;
    setDownloading(true);
    try {
      // ── QR matrix (pure data, no canvas/DPR involved) ─────────────────────
      const matrix     = await QRCode.create(qrUrl, { errorCorrectionLevel: "H" });
      const numModules = matrix.modules.size;
      const modData = matrix.modules.data as unknown as Uint8ClampedArray;

      // Integer module size → every fillRect lands on an exact pixel boundary
      const modPx      = Math.max(3, Math.floor(QR_DISPLAY / numModules));
      const qrPx       = modPx * numModules; // actual rendered QR size

      // ── Layout (all values derived from qrPx so nothing overlaps) ─────────
      const W      = 210;
      const PAD    = 12;                    // quiet-zone padding inside box
      const BOX    = qrPx + PAD * 2;
      const BOX_X  = Math.floor((W - BOX) / 2);
      const BOX_Y  = 152;
      const SCAN_Y = BOX_Y + BOX + 16;     // "SCAN TO ORDER" baseline
      const FOOT_Y = SCAN_Y + 22;          // footer top
      const H      = FOOT_Y + 44;          // total card height

      // ── Canvas ────────────────────────────────────────────────────────────
      const out = document.createElement("canvas");
      out.width  = W * SCALE;
      out.height = H * SCALE;
      const ctx  = out.getContext("2d")!;
      ctx.scale(SCALE, SCALE);

      // Preload Aura logo for canvas rendering
      const logoImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = "/aura-logo.png";
      });

      // Background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // ── Header ────────────────────────────────────────────────────────────
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, W, 68);

      // Aura Logo badge / image
      if (logoImg && logoImg.naturalWidth > 0) {
        const logoSize = 36;
        const logoX = 18;
        const logoY = 16;
        
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(logoX, logoY, logoSize, logoSize, 8);
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.clip();
        
        const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
        let dw = logoSize - 4;
        let dh = logoSize - 4;
        if (aspect > 1) {
          dh = dw / aspect;
        } else {
          dw = dh * aspect;
        }
        const dx = logoX + (logoSize - dw) / 2;
        const dy = logoY + (logoSize - dh) / 2;
        ctx.drawImage(logoImg, dx, dy, dw, dh);
        ctx.restore();
      } else {
        // Fallback stylish icon box
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.roundRect(18, 16, 36, 36, 8);
        ctx.fill();
      }

      ctx.textBaseline = "middle";
      ctx.textAlign    = "left";
      ctx.font         = "900 16px system-ui,-apple-system,sans-serif";
      ctx.fillStyle    = "#ffffff";
      ctx.fillText("Aura", 62, 27);

      ctx.font         = "800 8.5px system-ui,-apple-system,sans-serif";
      ctx.fillStyle    = "#f59e0b";
      ctx.fillText("LUXURY DINING", 62, 42);

      ctx.font         = "700 7.5px system-ui,-apple-system,sans-serif";
      ctx.fillStyle    = "#94a3b8";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("SMART DINING EXPERIENCE", 18, 62);

      // ── Gold accent line ──────────────────────────────────────────────────
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0,   "#b45309");
      grad.addColorStop(0.3, "#f59e0b");
      grad.addColorStop(0.5, "#fef08a");
      grad.addColorStop(0.7, "#f59e0b");
      grad.addColorStop(1,   "#b45309");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 68, W, 3);

      // ── Table label + number ──────────────────────────────────────────────
      ctx.textAlign = "center";

      ctx.font      = "700 9px system-ui,-apple-system,sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("TABLE", W / 2, 96);

      ctx.font      = "900 36px system-ui,-apple-system,sans-serif";
      ctx.fillStyle = "#0f172a";
      ctx.fillText(String(table.tableNumber), W / 2, 138);

      // ── QR box ────────────────────────────────────────────────────────────
      ctx.beginPath();
      ctx.roundRect(BOX_X, BOX_Y, BOX, BOX, 10);
      ctx.fillStyle   = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth   = 1.5;
      ctx.stroke();

      // ── QR modules — integer coordinates, pixel-perfect ───────────────────
      const qrX = BOX_X + PAD;
      const qrY = BOX_Y + PAD;
      ctx.fillStyle = "#000000";
      for (let r = 0; r < numModules; r++) {
        for (let c = 0; c < numModules; c++) {
          if (modData[r * numModules + c]) {
            ctx.fillRect(qrX + c * modPx, qrY + r * modPx, modPx, modPx);
          }
        }
      }

      // ── "SCAN TO ORDER" ───────────────────────────────────────────────────
      ctx.font      = "700 10px system-ui,-apple-system,sans-serif";
      ctx.fillStyle = "#64748b";
      ctx.fillText("SCAN TO ORDER", W / 2, SCAN_Y);

      // ── Footer ────────────────────────────────────────────────────────────
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, FOOT_Y, W, 44);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(0, FOOT_Y);
      ctx.lineTo(W, FOOT_Y);
      ctx.stroke();

      ctx.fillStyle = "#f59e0b";
      ctx.fillRect((W - 24) / 2, FOOT_Y + 10, 24, 1.5);

      ctx.font      = "700 9.5px system-ui,-apple-system,sans-serif";
      ctx.fillStyle = "#475569";
      ctx.fillText(hotelName.toUpperCase(), W / 2, FOOT_Y + 30);

      // ── Download ──────────────────────────────────────────────────────────
      const link = document.createElement("a");
      link.download = `Aura-Table-${table.tableNumber}.png`;
      link.href     = out.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col group hover:shadow-md hover:border-slate-200 dark:hover:border-slate-600 transition-all duration-200">

      {/* ── Printable card area ───────────────────────────────────────────── */}
      <div ref={printRef} className="flex flex-col" style={{ background: "#ffffff" }}>

        {/* Header — dark luxury bar */}
        <div style={{ background: "#0f172a", padding: "16px 18px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              overflow: "hidden",
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/aura-logo.png"
                alt="Aura"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>
            <div style={{ lineHeight: 1.15 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <span style={{ fontSize: 16, fontWeight: 900, color: "#ffffff", letterSpacing: "-0.01em" }}>
                  Aura
                </span>
                <span style={{ fontSize: 9, fontWeight: 800, color: "#f59e0b", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                  Luxury
                </span>
              </div>
              <p style={{ fontSize: 8.5, fontWeight: 700, color: "#f59e0b", letterSpacing: "0.14em", textTransform: "uppercase", marginTop: 1 }}>
                Dining
              </p>
            </div>
          </div>
          <p style={{ fontSize: 8, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.22em", textTransform: "uppercase", marginTop: 8 }}>
            Smart Dining Experience
          </p>
        </div>

        {/* Gold accent line */}
        <div style={{ height: 3, background: "linear-gradient(90deg, #b45309 0%, #f59e0b 35%, #fef08a 50%, #f59e0b 65%, #b45309 100%)" }} />

        {/* Body */}
        <div style={{ padding: "20px 20px 16px", textAlign: "center", background: "#ffffff" }}>
          <p style={{ fontSize: 9, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.28em", textTransform: "uppercase", marginBottom: 4 }}>
            Table
          </p>
          <p style={{ fontSize: 36, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.03em", lineHeight: 1, marginBottom: 16 }}>
            {table.tableNumber}
          </p>

          {qrUrl ? (
            <>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
                <div style={{ padding: 10, border: "1.5px solid #f1f5f9", borderRadius: 12, background: "#ffffff" }}>
                  <QRCodeCanvas
                    value={qrUrl}
                    size={148}
                    level="H"
                    includeMargin={false}
                    style={{ display: "block" }}
                  />
                </div>
              </div>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#64748b", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                Scan to Order
              </p>
            </>
          ) : (
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              width: 168, height: 168, margin: "0 auto 14px",
              border: "2px dashed #e2e8f0", borderRadius: 12,
            }}>
              <p style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, textAlign: "center", padding: "0 16px", lineHeight: 1.5 }}>
                QR not yet<br />generated
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ background: "#f8fafc", borderTop: "1px solid #f1f5f9", padding: "10px 20px", textAlign: "center" }}>
          <div style={{ width: 24, height: 1.5, background: "#f59e0b", margin: "0 auto 6px", borderRadius: 1 }} />
          <p style={{ fontSize: 9.5, fontWeight: 700, color: "#475569", letterSpacing: "0.14em", textTransform: "uppercase" }}>
            {hotelName}
          </p>
        </div>
      </div>

      {/* ── Controls ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 p-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-700/30">
        {!qrUrl ? (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="
              flex-1 flex items-center justify-center gap-1.5
              py-2 rounded-xl text-[12px] font-bold
              bg-slate-800 hover:bg-slate-700 dark:bg-slate-600 dark:hover:bg-slate-500
              disabled:opacity-60 text-white transition-all duration-200
            "
          >
            {generating
              ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} />
              : <Sparkles className="w-3.5 h-3.5" strokeWidth={2.5} />
            }
            {generating ? "Generating…" : "Generate QR"}
          </button>
        ) : (
          <>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="
                flex-1 flex items-center justify-center gap-1.5
                py-2 rounded-xl text-[12px] font-bold
                bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60
                text-white shadow-[0_2px_8px_rgba(249,115,22,0.28)]
                hover:shadow-[0_4px_14px_rgba(249,115,22,0.38)]
                transition-all duration-200
              "
            >
              {downloading
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} />
                : <Download className="w-3.5 h-3.5" strokeWidth={2.5} />
              }
              {downloading ? "Saving…" : "Download PNG"}
            </button>

            <button
              onClick={handleGenerate}
              disabled={generating}
              title="Regenerate QR"
              className="
                p-2 rounded-xl text-slate-400 dark:text-slate-500
                hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300
                disabled:opacity-60 transition-all duration-150
              "
            >
              <RefreshCw className={`w-3.5 h-3.5 ${generating ? "animate-spin" : ""}`} strokeWidth={2} />
            </button>
          </>
        )}

        <button
          onClick={() => onDelete(table.id)}
          className="
            p-2 rounded-xl text-slate-400 dark:text-slate-500
            hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 dark:hover:text-red-400
            transition-all duration-150
          "
          title="Remove table"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
