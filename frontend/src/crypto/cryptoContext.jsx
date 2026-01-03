import { createContext, useContext, useState } from "react"
import { deriveKey } from "./keyDerivation"

const CryptoContext = createContext()

const SALT_KEY = "fintech-user-salt"

export function CryptoProvider({ children }) {
  const [key, setKey] = useState(null)
  const [locked, setLocked] = useState(true)

  async function unlock(password) {
    if (!password) throw new Error("Password required")

    let saltBase64 = localStorage.getItem(SALT_KEY)

    if (!saltBase64) {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      saltBase64 = btoa(String.fromCharCode(...salt))
      localStorage.setItem(SALT_KEY, saltBase64)
    }

    const salt = Uint8Array.from(atob(saltBase64), c => c.charCodeAt(0))
    const derivedKey = await deriveKey(password, salt)

    setKey(derivedKey)
    setLocked(false)
  }

  function lock() {
    setKey(null)
    setLocked(true)
  }

  function panic() {
    setKey(null)
    setLocked(true)
  }

  return (
    <CryptoContext.Provider value={{ key, locked, unlock, lock, panic }}>
      {children}
    </CryptoContext.Provider>
  )
}

export const useCrypto = () => useContext(CryptoContext)
