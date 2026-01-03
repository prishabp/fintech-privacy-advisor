import { useEffect, useState, useCallback } from "react"
import { loadEncryptedExpenses } from "./secureExpenseStore"
import { useCrypto } from "../crypto/cryptoContext"

export function useExpenses() {
  const { key } = useCrypto()
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)

  const reloadExpenses = useCallback(async () => {
    if (!key) {
      setExpenses([])
      setLoading(false)
      return
    }

    setLoading(true)
    const data = await loadEncryptedExpenses(key)
    setExpenses(data)
    setLoading(false)
  }, [key])

  useEffect(() => {
    reloadExpenses()
  }, [reloadExpenses])

  return { expenses, loading, reloadExpenses }
}
