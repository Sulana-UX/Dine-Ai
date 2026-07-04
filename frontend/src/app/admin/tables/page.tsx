import type { Metadata } from "next";
import QRManagerClient from "./_components/QRManagerClient";

export const metadata: Metadata = { title: "Table & QR — DineAI" };

export default function TablesPage() {
  return <QRManagerClient />;
}
