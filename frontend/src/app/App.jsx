import React from "react"
import ErrorBoundary from "./ErrorBoundary"
import { AuthProvider } from "../auth/AuthContext"
import { CryptoProvider, useCrypto } from "../crypto/cryptoContext"
import AdvisoryDashboard from "../advisory/AdvisoryDashboard"
import { useExpenses } from "../storage/useExpenses"
import AddExpense from "../expenses/AddExpense"
import ExpenseList from "../expenses/ExpenseList"
import UnlockGate from "../auth/UnlockGate"
import CsvImport from "../imports/CsvImport"
import ReceiptImport from "../ocr/ReceiptImport"
import VoiceImport from "../voice/VoiceImport"
import { saveEncryptedExpense } from "../storage/secureExpenseStore"

// Backup / Restore services
import {
  exportEncryptedBackup,
  restoreEncryptedBackup
} from "../backup/backupService"

/**
 * InnerApp handles the main layout and logic once providers are initialized.
 */
function InnerApp() {
  const { expenses, loading, reloadExpenses } = useExpenses()
  const { key, panic } = useCrypto()

  // --- Handlers ---

  async function handleReceiptImport(data) {
  if (!key) {
    alert("Encryption key not available")
    return
  }

  await saveEncryptedExpense(key, {
    id: crypto.randomUUID(),
    amount: data.amount,
    category: data.category,
    date: data.date,
  })

  reloadExpenses()
}

  async function handleVoiceImport(data) {
  if (!key) {
    alert("Encryption key not available")
    return
  }

  await saveEncryptedExpense(key, {
    id: crypto.randomUUID(),
    amount: data.amount,
    category: data.category,
    date: data.date,
  })

  reloadExpenses()
}

  async function handleCsvImport(rows) {
  if (!key) {
    alert("Encryption key not available")
    return
  }

  for (const row of rows) {
    // Only import expenses (negative amounts)
    if (row.amount >= 0) continue

    await saveEncryptedExpense(key, {
      id: crypto.randomUUID(),
      amount: Math.abs(row.amount),
      category: "imported",
      description: row.description,
      date: new Date(row.date).getTime(),
    })
  }

  reloadExpenses()
}

  async function handleBackup() {
    try {
      await exportEncryptedBackup(key)
    } catch (err) {
      console.error("Backup failed:", err)
      alert("Backup failed. Encryption key not available.")
    }
  }

  function handlePanic() {
    const confirmed = window.confirm(
      "Emergency Lock:\n\nThis will immediately lock access to your data.\nYou will need a backup to restore it.\n\nProceed?"
    )

    if (!confirmed) return

    panic()
    window.location.reload()
  }

  async function handleRestore(event) {
    const file = event.target.files[0]
    if (!file) return

    const confirmRestore = window.confirm(
      "Warning: This will overwrite all your current local data with the backup file. Do you want to proceed?"
    )

    if (!confirmRestore) {
      event.target.value = ""
      return
    }

    try {
      await restoreEncryptedBackup(key, file)
      window.location.reload()
    } catch (err) {
      console.error("Restore failed:", err)
      alert(
        "Restore failed. Ensure the file is valid and you are using the correct encryption key."
      )
    } finally {
      event.target.value = ""
    }
  }

  // --- Render Logic ---

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h2>Initializing secure local data</h2>
        <p>Decrypting and loading your expenses…</p>
      </div>
    )
  }

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "0 auto",
        padding: "24px",
        display: "flex",
        flexDirection: "column",
        gap: "32px",
      }}
    >
      {/* App Header */}
      <header style={{ borderBottom: "1px solid #eee", paddingBottom: "16px" }}>
        <h1 style={{ marginBottom: "4px" }}>FinTech Privacy Advisor</h1>
        <p style={{ color: "#666", fontSize: "14px" }}>
          Client-side • Encrypted • Explainable • Development mode (auth disabled)
        </p>

        {/* Backup & Restore Controls */}
        <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
          <button
            onClick={handleBackup}
            style={{
              padding: "6px 12px",
              fontSize: "13px",
              cursor: "pointer",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
            }}
          >
            Download Encrypted Backup
          </button>

          <button
            onClick={handlePanic}
            style={{
              padding: "6px 10px",
              fontSize: "13px",
              cursor: "pointer",
              color: "#b00020",
              border: "1px solid #b00020",
              background: "transparent",
            }}
          >
            Emergency Lock
          </button>

          <label
            style={{
              padding: "6px 12px",
              fontSize: "13px",
              cursor: "pointer",
              backgroundColor: "#f8f9fa",
              border: "1px solid #ccc",
              borderRadius: "4px",
              display: "inline-block",
            }}
          >
            Restore from Backup
            <input
              type="file"
              accept=".enc"
              onChange={handleRestore}
              style={{ display: "none" }}
            />
          </label>
        </div>
      </header>

      {/* Expense Input Section */}
      <section>
        <h2>Add an Expense</h2>
        <p style={{ color: "#555", fontSize: "14px", marginBottom: "16px" }}>
          Enter a transaction. Data is encrypted and stored locally.
        </p>
        <VoiceImport onConfirm={handleVoiceImport} />
        <AddExpense onAdded={reloadExpenses} />
        <ReceiptImport onConfirm={handleReceiptImport} />
        <CsvImport onConfirm={handleCsvImport} />

        <div style={{ marginTop: "24px" }}>
          <ExpenseList expenses={expenses} />
        </div>
      </section>

      {/* Advisory Section */}
      <section
        style={{
          backgroundColor: "#fcfcfc",
          padding: "20px",
          borderRadius: "8px",
        }}
      >
        <h2>Financial Advice & Insights</h2>
        <p style={{ color: "#555", fontSize: "14px", marginBottom: "20px" }}>
          Generated entirely on your device using explainable rules and AI logic.
        </p>
        <AdvisoryDashboard expenses={expenses} />
      </section>
    </div>
  )
}

/**
 * AppProviders wraps the application in necessary Context Providers.
 */
function AppProviders() {
  return (
    <CryptoProvider>
  <AuthProvider>
    <UnlockGate>
      <InnerApp />
    </UnlockGate>
  </AuthProvider>
</CryptoProvider>

  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProviders />
    </ErrorBoundary>
  )
}
