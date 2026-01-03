export default function FinancialSnapshot({ snapshot }) {
  if (!snapshot) return null

  return (
    <div
      style={{
        padding: "16px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        background: "#f9fafb",
        marginBottom: "16px",
      }}
    >
      <h3 style={{ marginBottom: "8px" }}>
        Your Financial Snapshot
      </h3>

      <ul style={{ fontSize: "14px", color: "#444" }}>
        <li>
          <strong>Total spent:</strong> ₹{snapshot.totalSpent.toFixed(0)}
        </li>
        <li>
          <strong>Average per expense:</strong> ₹{snapshot.average.toFixed(0)}
        </li>
        <li>
          <strong>Spending trend:</strong> {snapshot.trend}
        </li>
        <li>
          <strong>Recent spike detected:</strong>{" "}
          {snapshot.spendingSpike ? "Yes" : "No"}
        </li>

        {snapshot.allowedSpending != null && (
          <li>
            <strong>Monthly budget limit:</strong>{" "}
            ₹{snapshot.allowedSpending.toFixed(0)}
          </li>
        )}
      </ul>

      <p style={{ fontSize: "12px", color: "#777", marginTop: "8px" }}>
        Calculated locally from your encrypted data. No data leaves your device.
      </p>
    </div>
  )
}
