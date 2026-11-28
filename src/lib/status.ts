import type { StatusKey } from "./types";

/** Map a whole-day distance to a freshness status. */
export function getStatus(days: number, soonDays: number): StatusKey {
  if (days < 0) return "expired";
  if (days < soonDays) return "soon";
  return "fresh";
}

export interface StatusMeta {
  /** CSS custom property name for this status, resolved at the use site. */
  color: string;
}

export const STATUS_META: Record<StatusKey, StatusMeta> = {
  fresh: { color: "--fresh" },
  soon: { color: "--soon" },
  expired: { color: "--expired" },
};
