import { useState } from "react"
import { readReceiptText } from "./ocrReader"
// ✅ FIX APPLIED: Added .js extension to ensure correct file resolution
import { analyzeReceiptText } from "../ai/receiptRuleEngine.js"
import { analyzeReceiptWithAI } from "../ai/receiptAiAdapter"

export default function ReceiptImport({ onConfirm }) {
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  
  // Data State
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  
  // UI State
  const [error, setError] = useState(null)
  const [confidence, setConfidence] = useState("unknown")

  async function handleImageUpload(e) {
    const file = e.target.files[0]
    if (!file) return

    setLoading(true)
    setError(null)
    setProgress(0)
    setConfidence("unknown")

    try {
      // 1. Read (Scan)
      const text = await readReceiptText(file, setProgress)
      console.group("===== OCR RAW TEXT =====")
      console.log(text)
      console.groupEnd()

      // 2. Parse (Analyze using Rule Engine)
      const parsed = analyzeReceiptText(text)

      let aiResult = null

      // Call AI ONLY if confidence is medium or low (missing fields)
      if (parsed.amount == null || !parsed.date) {
        try {
          // Attempt to fill gaps with AI
          aiResult = await analyzeReceiptWithAI(text)
          
          // Merge AI results if Rule Engine failed
          if (parsed.amount == null && aiResult?.amount) {
            parsed.amount = aiResult.amount
            parsed.amount_in_inr = aiResult.amount // ensuring compatibility
          }
          if (!parsed.date && aiResult?.date) {
            parsed.date = aiResult.date
          }
        } catch (aiErr) {
          console.warn("AI fallback failed, sticking to rules", aiErr)
        }
      }

      // 3. Set Confidence Logic
      if (parsed.amount != null && parsed.date != null) {
        setConfidence("high")
      } else if (parsed.amount != null || parsed.date != null) {
        setConfidence("medium")
      } else {
        setConfidence("low")
      }

      // 4. Auto-fill Form
      if (parsed.amount != null) {
        // Use the INR amount if available, otherwise raw amount
        setAmount(parsed.amount_in_inr || parsed.amount || "")
      }
      if (parsed.date) {
        setDate(parsed.date.toISOString().slice(0, 10))
      }

    } catch (err) {
      console.error(err)
      setError("Failed to read receipt. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  function handleConfirm() {
    if (!amount) {
      setError("Amount is required")
      return
    }

    // Pass data up to parent (AddExpense or App)
    onConfirm({
      amount: Number(amount),
      date: date ? new Date(date).getTime() : Date.now(),
      category: "Receipt", // Default tag
    })

    // Reset UI
    setAmount("")
    setDate("")
    setProgress(0)
    setConfidence("unknown")
  }

  function handleRetry() {
    setAmount("")
    setDate("")
    setConfidence("unknown")
    setError(null)
    setProgress(0)
  }

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: "8px",
        padding: "16px",
        marginTop: "24px",
        background: "#fafafa",
      }}
    >
      <h3 style={{ marginTop: 0 }}>Scan Receipt</h3>

      <input
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        disabled={loading}
      />

      {loading && (
        <p style={{ marginTop: "12px", fontSize: "14px", color: "#666" }}>
          Processing Image… {progress}%
        </p>
      )}

      {error && (
        <p style={{ color: "red", marginTop: "12px", fontSize: "14px" }}>
          {error}
        </p>
      )}

      {/* Confidence Message */}
      {confidence !== "unknown" && !loading && !error && (
        <p style={{ fontSize: "13px", color: "#555", marginTop: "12px" }}>
          {confidence === "high" && "✅ Amount and date detected. Please verify."}
          {confidence === "medium" && "⚠️ Some details missing. Please check."}
          {confidence === "low" && "❌ Could not detect clear details. Please enter manually."}
        </p>
      )}

      {/* Verification Inputs */}
      {(amount || date || confidence !== "unknown") && !loading && (
        <div style={{ marginTop: "16px" }}>
          <div style={{ marginBottom: "8px" }}>
            <label style={{ fontSize: "14px" }}>Amount (₹)</label>
            <br />
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              style={{ padding: "6px", width: "100%", marginTop: "4px" }}
            />
          </div>

          <div style={{ marginBottom: "8px" }}>
            <label style={{ fontSize: "14px" }}>Date</label>
            <br />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              style={{ padding: "6px", width: "100%", marginTop: "4px" }}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button
              onClick={handleConfirm}
              style={{
                padding: "8px 12px",
                cursor: "pointer",
                background: "#007bff",
                color: "white",
                border: "none",
                borderRadius: "4px"
              }}
            >
              Use This Data
            </button>
            
            <button
              onClick={handleRetry}
              style={{
                padding: "8px 12px",
                cursor: "pointer",
                background: "transparent",
                border: "1px solid #ccc",
                borderRadius: "4px"
              }}
            >
              Clear / Retry
            </button>
          </div>
        </div>
      )}
    </div>
  )
}