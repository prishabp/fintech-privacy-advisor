import { createContext, useContext, useState } from "react"
import { useCrypto } from "../crypto/cryptoContext.jsx"

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("jwt"))
  const { clearKey } = useCrypto()   // ✅ FIX

  const login = (jwt) => {
    localStorage.setItem("jwt", jwt)
    setToken(jwt)
  }

  const logout = () => {
    localStorage.removeItem("jwt")
    clearKey()
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
