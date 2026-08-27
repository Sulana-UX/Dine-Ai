import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import AdminShell from "./_components/AdminShell";
import SuspensionGuard from "@/components/SuspensionGuard";
import StaffPwaRegister from "@/components/StaffPwaRegister";
import { staffPwaMetadata } from "@/lib/pwaMetadata";

export const metadata: Metadata = {
  title: "DineAI — Admin Dashboard",
  description: "Restaurant management dashboard for Aura Luxury Dining",
  ...staffPwaMetadata,
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <StaffPwaRegister />
      <SuspensionGuard />
      <div className="font-poppins antialiased min-h-screen">
        <AdminShell>{children}</AdminShell>
      </div>
    </ThemeProvider>
  );
}
