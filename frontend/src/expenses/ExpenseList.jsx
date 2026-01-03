export default function ExpenseList({ expenses }) {
  if (!expenses || expenses.length === 0) {
    return (
      <p style={{ fontSize: "14px", color: "#555" }}>
        No expenses added yet.
      </p>
    )
  }

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: "8px",
        padding: "16px",
        background: "#fff",
      }}
    >
      <h3 style={{ marginTop: 0 }}>Your Expenses</h3>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "14px",
        }}
      >
        <thead>
          <tr style={{ background: "#f4f6f8" }}>
            <th style={th}>Date</th>
            <th style={th}>Category</th>
            <th style={th}>Amount (₹)</th>
          </tr>
        </thead>

        <tbody>
          {expenses
            .slice()
            .reverse()
            .map((e) => (
              <tr key={e.id}>
                <td style={td}>
                  {new Date(e.date).toLocaleDateString()}
                </td>
                <td style={td}>{e.category}</td>
                <td style={{ ...td, fontWeight: "bold" }}>
                  ₹{e.amount}
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      <p style={{ fontSize: "12px", color: "#777", marginTop: "12px" }}>
        These expenses are decrypted locally and never leave your device.
      </p>
    </div>
  )
}

const th = {
  textAlign: "left",
  padding: "8px",
  borderBottom: "1px solid #ddd",
}

const td = {
  padding: "8px",
  borderBottom: "1px solid #eee",
}
