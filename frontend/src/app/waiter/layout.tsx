import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import SuspensionGuard from "@/components/SuspensionGuard";

export const metadata: Metadata = {
  title: "DineAI — Waiter Dashboard",
  description: "Live table management for Aura Luxury Dining floor staff",
};

export default function WaiterLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SuspensionGuard />
      {children}
    </ThemeProvider>
  );
}
