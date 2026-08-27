export const AZURE_BACKEND_URL = "https://dine-ai-backend-fhagaeh8fehkaxgt.austriaeast-01.azurewebsites.net";

/**
 * Returns the WebSocket / Socket.IO server base URL.
 * - Respects NEXT_PUBLIC_WS_URL if set in environment.
 * - In browser on hosted domains (e.g. Vercel), automatically uses the Azure backend URL.
 * - In local dev (localhost), falls back to http://localhost:3001.
 */
export function getWsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return AZURE_BACKEND_URL;
  }
  return "http://localhost:3001";
}
