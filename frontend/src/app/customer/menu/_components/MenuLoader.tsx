"use client";

import dynamic from "next/dynamic";

// ssr: false must live in a Client Component — page.tsx is a Server Component
// so it can't use this directly.
const CustomerMenuClient = dynamic(
  () => import("./CustomerMenuClient"),
  {
    ssr:     false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0a0908" }}>
        <div className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin" style={{ borderColor: "rgba(217,119,6,0.25)", borderTopColor: "#d97706" }} />
      </div>
    ),
  },
);

export default function MenuLoader() {
  return <CustomerMenuClient />;
}
