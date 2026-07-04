import type { Metadata } from "next";
import LiveOpsClient from "./_components/LiveOpsClient";

export const metadata: Metadata = {
  title: "Live Operations — DineAI",
  description: "Real-time table status and order tracking for Aura Luxury Dining",
};

// page.tsx is a Server Component — LiveOpsClient handles all interactivity.
export default function LiveOpsPage() {
  return <LiveOpsClient />;
}
