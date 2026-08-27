import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import SuspensionGuard from "@/components/SuspensionGuard";
import StaffPwaRegister from "@/components/StaffPwaRegister";
import { staffPwaMetadata } from "@/lib/pwaMetadata";

export const metadata: Metadata = {
  title: "DineAI — Waiter Dashboard",
  description: "Live table management for Aura Luxury Dining floor staff",
  ...staffPwaMetadata,
};

export default function WaiterLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <StaffPwaRegister />
      <SuspensionGuard />
      <div className="font-poppins antialiased min-h-screen">
        {children}
      </div>
    </ThemeProvider>
  );
}
