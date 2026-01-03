// Placeholder for frontend/src/storage/expenseStore.js
import { getDB } from "../storage/indexedDB"


export async function saveExpense(record) {
  const db = await getDB()

  await db.put("expenses", record)
}

export async function getExpenses() {
  const db = await getDB()

  return db.getAll("expenses")
}
