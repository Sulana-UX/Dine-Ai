import type { Metadata } from "next";

export const staffPwaMetadata: Pick<Metadata, "manifest" | "icons" | "appleWebApp"> = {
  manifest: "/staff-manifest.webmanifest",
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "DineAI",
    statusBarStyle: "black-translucent",
  },
};
