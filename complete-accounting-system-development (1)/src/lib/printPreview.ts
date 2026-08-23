import type { PrintOptions } from "./printTable";

export const PRINT_PREVIEW_EVENT = "app-print-preview";

/** Ask the app to open the print preview modal with the given document. */
export function requestPreview(options: PrintOptions) {
  window.dispatchEvent(new CustomEvent(PRINT_PREVIEW_EVENT, { detail: options }));
}
