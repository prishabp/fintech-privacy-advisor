import { useState } from "react"
import { parseCsv } from "./csvParser"

export default function CsvImport({ onConfirm }) {
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  async function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return

    try {
      const text = await file.text()
      const parsed = parseCsv(text)
      setRows(parsed)
      setError(null)
    } catch (err) {
      setRows([])
      setError(err.message)
    }
  }

  function handleConfirm() {
    if (rows.length === 0) return
    onConfirm(rows)
    setRows([])
  }

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: "8px",
        padding: "16px",
        marginTop: "24px",
        background: "#fafafa",
      }}
    >
      <h3>Import Bank Statement (CSV)</h3>

      <input
        type="file"
        accept=".csv"
        onChange={handleFileChange}
      />

      {error && (
        <p style={{ color: "red", marginTop: "12px" }}>
          {error}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <p style={{ marginTop: "16px" }}>
            Preview ({rows.length} transactions):
          </p>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr>
                <th style={th}>Date</th>
                <th style={th}>Description</th>
                <th style={th}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 10).map((r, i) => (
                <tr key={i}>
                  <td style={td}>{r.date}</td>
                  <td style={td}>{r.description}</td>
                  <td style={td}>{r.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {rows.length > 10 && (
            <p style={{ fontSize: "12px", color: "#666" }}>
              Showing first 10 rows only
            </p>
          )}

          <button
            onClick={handleConfirm}
            style={{
              marginTop: "16px",
              padding: "6px 12px",
              cursor: "pointer",
            }}
          >
            Confirm Import
          </button>
        </>
      )}
    </div>
  )
}

const th = {
  textAlign: "left",
  borderBottom: "1px solid #ccc",
  padding: "6px",
}

const td = {
  borderBottom: "1px solid #eee",
  padding: "6px",
}
