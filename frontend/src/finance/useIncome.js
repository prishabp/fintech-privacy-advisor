import { useState, useEffect } from "react"
import { useCrypto } from "../crypto/cryptoContext"
import { getDB } from "../storage/indexedDB"

import { encryptData } from "../crypto/encrypt"
import { decryptData } from "../crypto/decrypt"

export function useIncome() {
  const { key } = useCrypto()
  const [income, setIncome] = useState(null)

  useEffect(() => {
    async function load() {
      if (!key) return

      const db = await getDB()

      const record = await db.get("income", "profile")

      if (record && record.encryptedPayload) {
        const data = await decryptData(key, record.encryptedPayload)
        setIncome(data)
      }
    }

    load()
  }, [key])

  async function saveIncome(data) {
    if (!key) return

    const encryptedPayload = await encryptData(key, data)
    const db = await getDB()


    await db.put("income", {
      id: "profile",
      encryptedPayload
    })

    setIncome(data)
  }

  return { income, saveIncome }
}
