export default function AdviceCard({ advice, onExplain }) {
  const severityStyles = {
    positive: {
      color: "#2e7d32",
      background: "#e8f5e9",
      border: "#a5d6a7"
    },
    warning: {
      color: "#ed6c02",
      background: "#fff3e0",
      border: "#ffcc80"
    },
    critical: {
      color: "#d32f2f",
      background: "#fdecea",
      border: "#f5c6cb"
    }
  }

  const style = severityStyles[advice.severity] || {
    color: "#333",
    background: "#f5f5f5",
    border: "#ccc"
  }

  return (
    <div
      style={{
        border: `1px solid ${style.border}`,
        padding: "16px",
        borderRadius: "8px",
        background: style.background,
        display: "flex",
        flexDirection: "column",
        gap: "10px"
      }}
    >
      {/* Main Message */}
      <h4 style={{ margin: 0, color: style.color }}>
        {advice.message || "Financial Advisory Alert"}
      </h4>

      {/* Severity Indicator */}
      <div style={{ fontSize: "14px", color: style.color }}>
        <strong>Severity:</strong>{" "}
        {advice.severity.charAt(0).toUpperCase() + advice.severity.slice(1)}
      </div>

      {/* Explain Action */}
      <div>
        <button
          onClick={() => onExplain(advice)}
          style={{
            background: "transparent",
            border: `1px solid ${style.color}`,
            color: style.color,
            padding: "6px 12px",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "13px"
          }}
        >
          Why am I seeing this?
        </button>
      </div>
    </div>
  )
}
