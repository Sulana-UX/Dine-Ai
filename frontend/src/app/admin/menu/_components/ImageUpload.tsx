"use client";

import { useRef, useState } from "react";
import { UploadCloud, X, ImageIcon, Loader2 } from "lucide-react";

export interface ImageUploadProps {
  preview:     string;
  isUploading: boolean;
  onFile:      (file: File) => void;
  onClear:     () => void;
}

export default function ImageUpload({
  preview,
  isUploading,
  onFile,
  onClear,
}: ImageUploadProps) {
  const inputRef  = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    onFile(file);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    handleFile(e.target.files?.[0]);
    // reset so the same file can be re-selected after clearing
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  // ── Preview state ──────────────────────────────────────────────────────────
  if (preview) {
    return (
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-100 group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={preview}
          alt="Upload preview"
          className="w-full h-full object-cover"
        />

        {/* Uploading overlay */}
        {isUploading && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 text-white animate-spin" strokeWidth={2} />
            <span className="text-white text-[12px] font-semibold">Uploading to Cloudinary…</span>
          </div>
        )}

        {/* Clear button */}
        {!isUploading && (
          <button
            type="button"
            onClick={onClear}
            className="
              absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white
              flex items-center justify-center opacity-0 group-hover:opacity-100
              hover:bg-black/80 transition-all duration-150
            "
            aria-label="Remove image"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        )}

        {/* Replace label */}
        {!isUploading && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="
              absolute bottom-2 left-1/2 -translate-x-1/2
              text-[10px] font-bold text-white bg-black/50 px-3 py-1 rounded-full
              opacity-0 group-hover:opacity-100 hover:bg-black/70
              transition-all duration-150 whitespace-nowrap
            "
          >
            Replace image
          </button>
        )}

        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onInputChange} />
      </div>
    );
  }

  // ── Drop zone ──────────────────────────────────────────────────────────────
  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={onDrop}
      className={`
        w-full aspect-video rounded-xl border-2 border-dashed
        flex flex-col items-center justify-center gap-3
        transition-all duration-200 group
        ${isDragging
          ? "border-[#f97316] bg-orange-50"
          : "border-slate-200 bg-slate-50 hover:border-[#f97316] hover:bg-orange-50/50"
        }
      `}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-200 ${
        isDragging ? "bg-orange-100" : "bg-slate-100 group-hover:bg-orange-100"
      }`}>
        <ImageIcon className={`w-6 h-6 transition-colors duration-200 ${
          isDragging ? "text-[#f97316]" : "text-slate-400 group-hover:text-[#f97316]"
        }`} strokeWidth={1.5} />
      </div>

      <div className="text-center">
        <div className="flex items-center justify-center gap-1.5 mb-1">
          <UploadCloud className="w-3.5 h-3.5 text-[#f97316]" strokeWidth={2} />
          <span className="text-[12px] font-semibold text-slate-700">
            Click to upload
          </span>
          <span className="text-[12px] text-slate-400">or drag & drop</span>
        </div>
        <p className="text-[11px] text-slate-400">PNG, JPG, WEBP — max 10 MB</p>
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onInputChange} />
    </button>
  );
}
