export default function ExplanationPanel({ explanation, onClose }) {
  if (!explanation) return null

  return (
    <div
      style={{
        marginTop: "24px",
        padding: "20px",
        background: "#f4f6f8",
        border: "1px solid #ddd",
        borderRadius: "8px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h4 style={{ margin: 0 }}>Why am I seeing this advice?</h4>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            fontSize: "14px",
            cursor: "pointer",
            color: "#555",
          }}
        >
          ✕ Close
        </button>
      </div>

      {/* Context */}
      <p style={{ fontSize: "14px", color: "#555", margin: 0 }}>
        This explanation is generated locally based on your recent expenses and
        predefined financial rules.
      </p>

      {/* Explanation List */}
      <ul style={{ paddingLeft: "20px", margin: "8px 0" }}>
        {explanation.explanation.map((e, i) => (
          <li key={i} style={{ marginBottom: "6px", fontSize: "14px" }}>
            {e}
          </li>
        ))}
      </ul>

      {/* Footer */}
      <p style={{ fontSize: "12px", color: "#777", marginTop: "8px" }}>
        No data leaves your device. This advice is explainable and privacy-preserving.
      </p>
    </div>
  )
}
