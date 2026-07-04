import type { Metadata } from "next";
import KDSDashboard from "./_components/KDSDashboard";

export const metadata: Metadata = {
  title: "Kitchen Display · DineAI",
  description: "DineAI Kitchen Display System",
};

export default function ChefPage() {
  return <KDSDashboard />;
}
