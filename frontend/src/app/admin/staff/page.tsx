import type { Metadata } from "next";
import StaffDashboard from "./_components/StaffDashboard";

export const metadata: Metadata = { title: "Staff Management — DineAI" };

export default function StaffPage() {
  return <StaffDashboard />;
}


