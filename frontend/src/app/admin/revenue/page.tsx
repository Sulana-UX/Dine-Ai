import type { Metadata } from "next";
import RevenueClient from "./_components/RevenueClient";

export const metadata: Metadata = {
  title: "Revenue & Bills — Aura Admin",
};

export default function RevenuePage() {
  return <RevenueClient />;
}
