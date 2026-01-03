import { openDB } from "idb"

export function getDB() {
  return openDB("fintech-db", 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("expenses")) {
        db.createObjectStore("expenses", { keyPath: "id" })
      }
      if (!db.objectStoreNames.contains("income")) {
        db.createObjectStore("income", { keyPath: "id" })
      }
    }
  })
}

