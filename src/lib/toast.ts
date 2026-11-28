// Lightweight toast queue with an optional action (used for undo).
//
// Toast messages are already-translated strings: the caller renders copy
// through the active locale before pushing, so this module stays presentation
// only.

import { writable } from "svelte/store";

export type ToastKind = "info" | "success" | "error";

export interface ToastAction {
  label: string;
  run: () => void | Promise<void>;
}

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
  action?: ToastAction;
}

export const toasts = writable<Toast[]>([]);

let seq = 0;

export function pushToast(
  message: string,
  opts: { kind?: ToastKind; action?: ToastAction; duration?: number } = {},
): number {
  const id = ++seq;
  const toast: Toast = {
    id,
    message,
    kind: opts.kind ?? "info",
    action: opts.action,
  };
  toasts.update((list) => [...list, toast].slice(-4));
  const duration = opts.duration ?? (opts.action ? 6000 : 3200);
  if (typeof setTimeout === "function") {
    setTimeout(() => dismissToast(id), duration);
  }
  return id;
}

export function dismissToast(id: number): void {
  toasts.update((list) => list.filter((toast) => toast.id !== id));
}

export const toast = {
  info: (m: string, opts: Omit<Parameters<typeof pushToast>[1], "kind"> = {}) =>
    pushToast(m, { ...opts, kind: "info" }),
  success: (m: string, opts: Omit<Parameters<typeof pushToast>[1], "kind"> = {}) =>
    pushToast(m, { ...opts, kind: "success" }),
  error: (m: string, opts: Omit<Parameters<typeof pushToast>[1], "kind"> = {}) =>
    pushToast(m, { ...opts, kind: "error" }),
};
