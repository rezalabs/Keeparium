import { APP_NAME } from "./constants";

export type ShareResult = "shared" | "copied" | "cancelled" | "unsupported";

/** Share via Web Share API, falling back to clipboard. Best-effort. */
export async function shareText(text: string, title = APP_NAME): Promise<ShareResult> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      // The person dismissed the share sheet; not an error to report.
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      /* Fall through to unsupported. */
    }
  }
  return "unsupported";
}
