import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import AdminShell from "./_components/AdminShell";
import SuspensionGuard from "@/components/SuspensionGuard";

export const metadata: Metadata = {
  title: "DineAI — Admin Dashboard",
  description: "Restaurant management dashboard for Aura Luxury Dining",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SuspensionGuard />
      <AdminShell>{children}</AdminShell>
    </ThemeProvider>
  );
}
