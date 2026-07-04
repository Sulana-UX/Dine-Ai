import type { Metadata } from "next";
import StoreSettingsClient from "./_components/StoreSettingsClient";

export const metadata: Metadata = { title: "Store Settings — DineAI" };

export default function StoreSettingsPage() {
  return <StoreSettingsClient />;
}
