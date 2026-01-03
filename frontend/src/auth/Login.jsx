import { useState } from "react"
import { useAuth } from "./AuthContext"
import { useCrypto } from "../crypto/cryptoContext.jsx"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const { login } = useAuth()
  const { initializeKey } = useCrypto()

  async function handleSubmit(e) {
    e.preventDefault()

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    })

    const { token, salt } = await res.json()

    await initializeKey(password, salt)
    login(token)

    setPassword("") // clear sensitive input
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Login</h2>
      <input value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <button>Login</button>
    </form>
  )
}
