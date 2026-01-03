import { getDB } from "./indexedDB"
import { encryptData } from "../crypto/encrypt"
import { decryptData } from "../crypto/decrypt"

/**
 * Encrypts and saves a new expense to IndexedDB.
 */
export async function saveEncryptedExpense(key, expense) {
  const encryptedPayload = await encryptData(key, expense)
  const db = await getDB()

  await db.put("expenses", {
    id: expense.id,
    encryptedPayload,
    createdAt: Date.now()
  })
}

/**
 * Helper: Normalizes IV into a Uint8Array.
 * Handles: Uint8Array, ArrayBuffer, Base64 String, Array of Numbers, or Object-like Arrays.
 */
function normalizeIv(iv) {
  // 1. Already TypedArray
  if (iv instanceof Uint8Array) return iv
  if (iv instanceof ArrayBuffer) return new Uint8Array(iv)

  // 2. String (base64)
  if (typeof iv === "string") {
    return Uint8Array.from(atob(iv), c => c.charCodeAt(0))
  }

  // 3. Array of numbers (standard JSON backup format)
  if (Array.isArray(iv)) {
    return Uint8Array.from(iv)
  }

  // 4. Object with .length (like {"0": 12, "1": 255, length: 2})
  if (iv && typeof iv === "object" && typeof iv.length === "number") {
    const out = new Uint8Array(iv.length)
    for (let i = 0; i < iv.length; i++) {
      out[i] = iv[i]
    }
    return out
  }

  // 5. Numeric-keyed object fallback
  if (iv && typeof iv === "object") {
    const keys = Object.keys(iv)
      .filter(k => String(Number(k)) === k) // numeric keys only
      .map(Number)
      .sort((a, b) => a - b)
    if (keys.length > 0) {
      const out = new Uint8Array(keys.length)
      keys.forEach((k, i) => {
        out[i] = iv[k]
      })
      return out
    }
  }

  throw new TypeError("Cannot normalize iv: Unknown format")
}

/**
 * Helper: Normalizes Cipher into an ArrayBuffer.
 * Handles: ArrayBuffer, TypedArray, Base64 String, Array of Numbers.
 */
function normalizeCipherToArrayBuffer(cipher) {
  // 1. Already ArrayBuffer
  if (cipher instanceof ArrayBuffer) return cipher

  // 2. Typed array -> return underlying buffer
  if (ArrayBuffer.isView(cipher)) {
    if (cipher.buffer.byteLength === cipher.byteLength && cipher.byteOffset === 0) {
      return cipher.buffer
    }
    // If it's a slice/view, copy it to a new buffer
    return cipher.slice ? cipher.slice(0).buffer : Uint8Array.from(cipher).buffer
  }

  // 3. String (base64)
  if (typeof cipher === "string") {
    const binary = atob(cipher)
    const buffer = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      buffer[i] = binary.charCodeAt(i)
    }
    return buffer.buffer
  }

  // 4. Array of numbers (standard JSON backup format)
  if (Array.isArray(cipher)) {
    return Uint8Array.from(cipher).buffer
  }

  // 5. Object with .length
  if (cipher && typeof cipher === "object" && typeof cipher.length === "number") {
    const tmp = new Uint8Array(cipher.length)
    for (let i = 0; i < cipher.length; i++) {
      tmp[i] = cipher[i]
    }
    return tmp.buffer
  }

  // 6. Numeric-keyed object fallback
  if (cipher && typeof cipher === "object") {
    const keys = Object.keys(cipher)
      .filter(k => String(Number(k)) === k)
      .map(Number)
      .sort((a, b) => a - b)
    if (keys.length > 0) {
      const out = new Uint8Array(keys.length)
      keys.forEach((k, i) => {
        out[i] = cipher[k]
      })
      return out.buffer
    }
  }

  throw new TypeError("Cannot normalize cipher: Unknown format")
}

/**
 * Loads and decrypts all expenses from IndexedDB.
 * Robustly handles data normalization to prevent crashes.
 */
export async function loadEncryptedExpenses(key) {
  const db = await getDB()
  const records = await db.getAll("expenses")

  const decrypted = []

  for (const record of records) {
    let iv = record.encryptedPayload?.iv
    let cipher = record.encryptedPayload?.cipher

    // Skip obviously empty records
    if (!iv || !cipher) {
      console.warn("Skipping record with missing encrypted payload", record.id)
      continue
    }

    try {
      // Normalize inputs to ensure they are valid for WebCrypto
      iv = normalizeIv(iv)
      cipher = normalizeCipherToArrayBuffer(cipher)

      // Decrypt
      const expense = await decryptData(key, iv, cipher)
      decrypted.push(expense)
    } catch (err) {
      console.error(`Failed to decrypt record ${record.id}:`, err)
      // We do NOT delete the record here to avoid accidental data loss.
      // We just skip adding it to the UI list.
    }
  }

  return decrypted
}