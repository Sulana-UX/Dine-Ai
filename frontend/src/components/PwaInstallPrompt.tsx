"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Sparkles, Share2 } from "lucide-react";
import Image from "next/image";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already running as an installed standalone PWA
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // Check if user recently dismissed the prompt within the last 24 hours
    const dismissedTime = localStorage.getItem("dineai_pwa_dismissed");
    if (dismissedTime && Date.now() - parseInt(dismissedTime, 10) < 24 * 60 * 60 * 1000) {
      return;
    }

    // Detect iOS
    const ua = window.navigator.userAgent;
    const isIosDevice =
      /iPad|iPhone|iPod/.test(ua) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIos(isIosDevice);

    // Capture standard PWA install event (Chrome / Edge / Android)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Display prompt after a brief 1.5s delay
      setTimeout(() => setShowPrompt(true), 1500);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    const handleAppInstalled = () => {
      setShowPrompt(false);
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("appinstalled", handleAppInstalled);

    // For iOS devices, display guide prompt if not in standalone
    if (isIosDevice && !isStandalone) {
      const timer = setTimeout(() => setShowPrompt(true), 2500);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.removeEventListener("appinstalled", handleAppInstalled);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIosGuide(false);
    localStorage.setItem("dineai_pwa_dismissed", Date.now().toString());
  };

  if (isInstalled || !showPrompt) return null;

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 right-5 z-[9999] max-w-sm w-[calc(100%-2.5rem)] bg-slate-900/95 text-white backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-4 sm:p-5"
        >
          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="absolute top-3.5 right-3.5 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3.5">
            {/* App Icon */}
            <div className="relative shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/30 border border-orange-500/30 flex items-center justify-center shadow-inner overflow-hidden">
              <Image
                src="/icons/staff-192.png"
                alt="DineAI Staff"
                width={40}
                height={40}
                className="w-10 h-10 object-contain rounded-lg"
              />
            </div>

            <div className="flex-1 pr-4">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-amber-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Staff App
                </span>
              </div>
              <h3 className="text-[14px] font-bold text-slate-100 leading-tight">
                Install DineAI Portal
              </h3>
              <p className="text-[12px] text-slate-400 mt-1 leading-relaxed">
                Install on your device for fast access, live notifications & full-screen mode.
              </p>
            </div>
          </div>

          {/* iOS Guide */}
          {showIosGuide ? (
            <div className="mt-3.5 p-3 bg-slate-800/90 border border-slate-700 rounded-xl text-[12px] text-slate-300 space-y-2">
              <p className="font-semibold text-amber-400 flex items-center gap-1.5">
                <Share2 className="w-4 h-4" /> To Install on iPhone / iPad:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-300">
                <li>Tap the <strong>Share</strong> button in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              </ol>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2.5">
              <button
                onClick={handleInstallClick}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[13px] font-bold shadow-lg shadow-orange-500/25 transition-all duration-150 active:scale-[0.98]"
              >
                <Download className="w-4 h-4" /> Install App
              </button>
              <button
                onClick={handleDismiss}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-[12px] font-semibold transition-colors"
              >
                Maybe Later
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
