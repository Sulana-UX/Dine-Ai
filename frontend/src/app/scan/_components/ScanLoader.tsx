"use client";

import dynamic from "next/dynamic";

const ScanClient = dynamic(() => import("./ScanClient"), {
  ssr:     false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0c0b09" }}>
      <div
        className="w-10 h-10 rounded-full border-4 animate-spin"
        style={{ borderColor: "rgba(217,119,6,0.25)", borderTopColor: "#d97706" }}
      />
    </div>
  ),
});

export default function ScanLoader() {
  return <ScanClient />;
}
