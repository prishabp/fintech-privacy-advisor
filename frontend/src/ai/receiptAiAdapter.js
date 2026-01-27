/**
 * AI Adapter (SAFE + BROWSER-COMPATIBLE)
 * - Works in browser (no crash)
 * - Works in Tauri (invoke enabled)
 * - Gracefully falls back if unavailable
 */
export async function analyzeReceiptWithAI(ocrText) {
  if (!ocrText || typeof ocrText !== "string") {
    return { status: "fail" }
  }

  // Detect if running inside Tauri
  const isTauri =
    typeof window !== "undefined" &&
    window.__TAURI__ &&
    window.__TAURI__.invoke

  if (!isTauri) {
    // Browser mode → AI not available
    return { status: "fail" }
  }

  try {
    // Lazy import (ONLY executed in Tauri)
    const { invoke } = window.__TAURI__

    const result = await invoke("analyze_receipt_text", {
      text: ocrText,
    })

    if (!result || typeof result !== "object") {
      return { status: "fail" }
    }

    if (result.status === "ok" || result.status === "partial") {
      return result
    }

    return { status: "fail" }
  } catch (err) {
    console.warn("AI analysis failed:", err)
    return { status: "fail" }
  }
}
