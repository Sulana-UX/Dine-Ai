export const AZURE_BACKEND_URL =
  "https://dine-ai-backend-fhagaeh8fehkaxgt.austriaeast-01.azurewebsites.net";

/**
 * Returns the WebSocket / Socket.IO server base URL.
 * - In browser on hosted domains (e.g. Vercel), automatically uses the live Azure backend URL.
 * - In local dev (localhost), falls back to http://localhost:3001 or NEXT_PUBLIC_WS_URL.
 */
export function getWsUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_WS_URL?.trim();

  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    if (
      envUrl &&
      envUrl.startsWith("https://") &&
      !envUrl.includes("vercel.app")
    ) {
      return envUrl.replace(/\/$/, "");
    }
    return AZURE_BACKEND_URL;
  }

  if (envUrl && envUrl !== "/") {
    return envUrl.replace(/\/$/, "");
  }

  return "http://localhost:3001";
}
