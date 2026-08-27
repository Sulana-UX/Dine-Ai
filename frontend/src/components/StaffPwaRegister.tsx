"use client";

import { useEffect } from "react";
import PwaInstallPrompt from "./PwaInstallPrompt";

export default function StaffPwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // Dev-server chunk URLs aren't stable across rebuilds — caching them
      // causes ChunkLoadError after a hot reload. Only run the service
      // worker (and thus true standalone install) against a production build.
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((reg) => reg.unregister());
      });
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Installability is a progressive enhancement — ignore failures.
    });
  }, []);

  return <PwaInstallPrompt />;
}
