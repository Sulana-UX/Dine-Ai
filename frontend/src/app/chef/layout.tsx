import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import SuspensionGuard from "@/components/SuspensionGuard";
import StaffPwaRegister from "@/components/StaffPwaRegister";
import { staffPwaMetadata } from "@/lib/pwaMetadata";

export const metadata: Metadata = {
  title: "DineAI — Chef Dashboard",
  description: "Live kitchen order management for Aura Luxury Dining",
  ...staffPwaMetadata,
};

export default function ChefLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <StaffPwaRegister />
      <SuspensionGuard />
      <div className="h-screen overflow-hidden font-poppins antialiased">{children}</div>
    </ThemeProvider>
  );
}
