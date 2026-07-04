import type { Metadata } from "next";
import MenuClient from "./_components/MenuClient";

export const metadata: Metadata = { title: "Menu Management — DineAI" };

export default function MenuPage() {
  return <MenuClient />;
}
