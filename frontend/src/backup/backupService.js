import { getDB } from "../storage/indexedDB"
import { encryptData } from "../crypto/encrypt"
import { decryptData } from "../crypto/decrypt"

/**
 * EXPORT BACKUP
 * - FIX: Converts inner binary data to Arrays so they survive JSON.stringify
 * - Encrypts the database blob ONCE
 */
export async function exportEncryptedBackup(key) {
  if (!key) throw new Error("Encryption key not available")

  const db = await getDB()

  const expensesRaw = await db.getAll("expenses")
  const incomeRaw = await db.getAll("income")

  // --- SANITIZATION STEP ---
  // We must convert binary buffers to simple Arrays (numbers),
  // otherwise JSON.stringify will turn them into {} and destroy data.

  const expenses = expensesRaw.map(e => ({
    ...e,
    encryptedPayload: {
      iv: Array.from(e.encryptedPayload.iv), // Uint8Array -> [1, 2, 3...]
      cipher: Array.from(new Uint8Array(e.encryptedPayload.cipher)) // Buffer -> [1, 2, 3...]
    }
  }))

  const income = incomeRaw.map(i => ({
    ...i,
    encryptedPayload: {
      iv: Array.from(i.encryptedPayload.iv),
      cipher: Array.from(new Uint8Array(i.encryptedPayload.cipher))
    }
  }))

  const payload = {
    expenses,
    income,
    exportedAt: Date.now(),
  }

  // Now encryption works safely because everything is standard JSON
  const encrypted = await encryptData(key, payload)

  const fileBlob = new Blob(
    [
      JSON.stringify({
        iv: Array.from(encrypted.iv),
        cipher: Array.from(new Uint8Array(encrypted.cipher)),
      }),
    ],
    { type: "application/octet-stream" }
  )

  const url = URL.createObjectURL(fileBlob)
  const a = document.createElement("a")
  a.href = url
  a.download = `fintech-backup-${Date.now()}.enc`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * RESTORE BACKUP
 * - Decrypts ONCE
 * - Writes Arrays directly to DB
 * - Note: Your secureExpenseStore.js loader MUST handle Arrays (which it does!)
 */
export async function restoreEncryptedBackup(key, file) {
  if (!key) throw new Error("Encryption key not available")

  const text = await file.text()
  const parsed = JSON.parse(text)

  const iv = Uint8Array.from(parsed.iv)
  const cipher = Uint8Array.from(parsed.cipher).buffer

  const decrypted = await decryptData(key, iv, cipher)

  // Verify the structure before wiping data
  if (!decrypted.expenses || !decrypted.income) {
     throw new Error("Invalid backup: Missing data stores")
  }

  const db = await getDB()
  const tx = db.transaction(["expenses", "income"], "readwrite")

  // Clear existing data to prevent duplicates/conflicts
  await tx.objectStore("expenses").clear()
  await tx.objectStore("income").clear()

  // Restore Expenses
  for (const e of decrypted.expenses || []) {
    await tx.objectStore("expenses").put(e)
  }

  // Restore Income
  for (const i of decrypted.income || []) {
    await tx.objectStore("income").put(i)
  }

  await tx.done
}