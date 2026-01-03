import { useState } from "react"
import { useCrypto } from "../crypto/cryptoContext"
import { saveEncryptedExpense } from "../storage/secureExpenseStore"

export default function AddExpense({ onAdded }) {
  const { key } = useCrypto()
  const [amount, setAmount] = useState("")
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState(null)

  async function add() {
    if (!key) {
      setStatus("Encryption key not available. Auth is disabled in dev mode.")
      return
    }

    if (!amount || isNaN(amount)) {
      setStatus("Please enter a valid numeric amount.")
      return
    }

    await saveEncryptedExpense(key, {
      id: crypto.randomUUID(),
      amount: Number(amount),
      category: category || "General",
      date: Date.now(),
    })
    onAdded?.()

    setAmount("")
    setCategory("")
    setStatus("✅ Expense encrypted and stored locally.")
  }

  return (
    <div
      style={{
        padding: "16px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        background: "#fafafa",
        maxWidth: "400px",
      }}
    >
      <h3 style={{ marginTop: 0 }}>Add a New Expense</h3>

      <p style={{ fontSize: "14px", color: "#555" }}>
        This expense will be encrypted and saved locally on your device.
      </p>

      {/* Amount */}
      <div style={{ marginBottom: "12px" }}>
        <label style={{ fontSize: "14px" }}>
          Amount (₹)
        </label>
        <br />
        <input
          type="number"
          placeholder="e.g. 1200"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{
            width: "100%",
            padding: "6px",
            marginTop: "4px",
          }}
        />
      </div>

      {/* Category */}
      <div style={{ marginBottom: "12px" }}>
        <label style={{ fontSize: "14px" }}>
          Category
        </label>
        <br />
        <input
          placeholder="e.g. Food, Travel, Rent"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{
            width: "100%",
            padding: "6px",
            marginTop: "4px",
          }}
        />
      </div>

      <button
        onClick={add}
        style={{
          padding: "8px 12px",
          cursor: "pointer",
        }}
      >
        Save Expense
      </button>

      {/* Status Message */}
      {status && (
        <p style={{ marginTop: "10px", fontSize: "13px", color: "#333" }}>
          {status}
        </p>
      )}
    </div>
  )
}
