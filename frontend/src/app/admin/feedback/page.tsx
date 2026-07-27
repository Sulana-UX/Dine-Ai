import type { Metadata } from "next";
import FeedbackClient from "./_components/FeedbackClient";

export const metadata: Metadata = {
  title: "Feedback — Aura Admin",
};

export default function FeedbackPage() {
  return <FeedbackClient />;
}
