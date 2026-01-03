import { Routes, Route, Navigate } from "react-router-dom"
import AddExpense from "../expenses/AddExpense"
import ExpenseList from "../expenses/ExpenseList"
import AdvisoryDashboard from "../advisory/AdvisoryDashboard"

export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/expenses" />} />

      <Route
        path="/expenses"
        element={
          <>
            <AddExpense />
            <ExpenseList />
          </>
        }
      />

      <Route
        path="/advice"
        element={<AdvisoryDashboard />}
      />
    </Routes>
  )
}
