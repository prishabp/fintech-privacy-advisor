import { useState } from "react"
import { useCrypto } from "../crypto/cryptoContext"

export default function UnlockGate({ children }) {
  const { locked, unlock } = useCrypto()
  const [password, setPassword] = useState("")
  const [error, setError] = useState(null)

  async function handleUnlock() {
    try {
      await unlock(password)
      setError(null)
    } catch {
      setError("Invalid password")
    }
  }

  if (!locked) return children

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <h2>Unlock Your Data</h2>

      <input
        type="password"
        placeholder="Enter encryption password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        style={{ padding: "8px", width: "240px" }}
      />

      <button
        onClick={handleUnlock}
        style={{ padding: "8px 14px", cursor: "pointer" }}
      >
        Unlock
      </button>

      {error && (
        <p style={{ color: "red", fontSize: "13px" }}>{error}</p>
      )}
    </div>
  )
}
