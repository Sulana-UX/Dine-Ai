import type { Metadata } from "next";
import MenuLoader from "./_components/MenuLoader";

export const metadata: Metadata = {
  title:       "Menu · DineAI",
  description: "Browse our menu and order directly from your table.",
};

export default function CustomerMenuPage() {
  return <MenuLoader />;
}
