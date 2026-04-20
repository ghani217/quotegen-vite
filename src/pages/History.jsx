// src/pages/History.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getAllDocuments } from "../utils/db";
import { generatePDF } from "../utils/pdf";
import { fmt, fmtDate } from "../utils/config";

export default function History() {
  const nav = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    getAllDocuments()
      .then(setDocs)
      .catch(() => toast.error("Failed to load — check Firebase config"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = docs.filter(d => {
    const matchType = filter === "all" || d.type === filter;
    const term = search.toLowerCase();
    const matchSearch = !term || d.customer?.name?.toLowerCase().includes(term) || d.invoiceNumber?.toLowerCase().includes(term);
    return matchType && matchSearch;
  });

  const fmtMoney = n => `₹${parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}`;

  const download = (doc) => { generatePDF(doc, doc.type); toast.success("PDF downloaded!"); };

  return (
    <div className="page">
      <div className="topbar">
        <div className="topbar-inner">
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <button className="back-btn" onClick={() => nav("/")}>← Back</button>
            <h1>📋 Document History</h1>
          </div>
          <button className="btn btn-primary" onClick={() => nav("/")}>+ New</button>
        </div>
      </div>

      <div className="content">
        {/* Filters */}
        <div className="filter-bar">
          <div className="ftabs">
            {["all","invoice","quotation"].map(f => (
              <button key={f} className={`ftab${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>
                {f === "all" ? "All" : f === "invoice" ? "🧾 Invoices" : "📝 Quotations"}
              </button>
            ))}
          </div>
          <input
            type="text" placeholder="Search customer or invoice no..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex:1, minWidth:200, background:"var(--bg3)", border:"1px solid var(--border)", borderRadius:8, color:"var(--text)", padding:"7px 12px", fontFamily:"'DM Sans',sans-serif", fontSize:13, outline:"none" }}
          />
        </div>

        {loading && <div className="spinner-wrap"><div className="spinner" /> Loading...</div>}

        {!loading && filtered.length === 0 && (
          <div className="empty">
            <div className="ico">🗂️</div>
            <h3>No documents found</h3>
            <p>{search || filter !== "all" ? "Try changing your filters." : "Create your first quotation or invoice to get started."}</p>
            <button className="btn btn-primary" style={{ marginTop:18 }} onClick={() => nav("/")}>Go to Dashboard</button>
          </div>
        )}

        {!loading && filtered.map(doc => (
          <div key={doc.id} className="doc-card">
            <div className="doc-header">
              <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                <span className={`badge badge-${doc.type}`}>{doc.type}</span>
                {doc.invoiceNumber && <span style={{ fontFamily:"'DM Mono',monospace", fontSize:11, color:"#a78bfa" }}>{doc.invoiceNumber}</span>}
                <span style={{ fontWeight:600, fontSize:14 }}>{doc.customer?.name}</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                <span style={{ fontFamily:"'DM Mono',monospace", color:"var(--green)", fontWeight:600 }}>{fmtMoney(doc.grandTotal)}</span>
                <span style={{ color:"var(--text3)", fontSize:12 }}>{fmtDate(doc.date || doc.createdAt)}</span>
              </div>
            </div>
            <div className="doc-actions">
              <button className="btn btn-secondary" style={{ fontSize:12, padding:"5px 12px" }} onClick={() => setExpanded(expanded === doc.id ? null : doc.id)}>
                {expanded === doc.id ? "▲ Hide" : "▼ Details"}
              </button>
              <button className="btn btn-secondary" style={{ fontSize:12, padding:"5px 12px" }} onClick={() => download(doc)}>
                📄 Download PDF
              </button>
            </div>

            {expanded === doc.id && (
              <div className="doc-detail">
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:18, marginBottom:16 }}>
                  <div>
                    <div style={{ fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Customer</div>
                    <div style={{ fontWeight:600 }}>{doc.customer?.name}</div>
                    <div style={{ fontSize:12, color:"var(--text2)" }}>{doc.customer?.address}</div>
                    <div style={{ fontSize:12, color:"var(--text2)" }}>{doc.customer?.phone}</div>
                    {doc.customer?.gst && <div style={{ fontSize:12, color:"var(--text2)" }}>GSTIN: {doc.customer?.gst}</div>}
                  </div>
                  <div>
                    <div style={{ fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Summary</div>
                    {[["Subtotal", doc.subtotal], ["GST", doc.gstTotal], ["Grand Total", doc.grandTotal]].map(([l, v]) => (
                      <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:13, padding:"3px 0", color: l === "Grand Total" ? "var(--text)" : "var(--text2)", fontWeight: l === "Grand Total" ? 600 : 400, borderTop: l === "Grand Total" ? "1px solid var(--border)" : "none", marginTop: l === "Grand Total" ? 4 : 0, paddingTop: l === "Grand Total" ? 6 : 3 }}>
                        <span>{l}</span><span style={{ fontFamily:"'DM Mono',monospace" }}>{fmt(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8 }}>Items</div>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Item</th><th>Qty</th><th>Price</th><th>GST</th><th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.items?.map((item, i) => {
                      const sub = item.qty * item.price;
                      const gstAmt = (sub * item.gstPercent) / 100;
                      return (
                        <tr key={i}>
                          <td>{item.name}</td>
                          <td>{item.qty}</td>
                          <td>{fmt(item.price)}</td>
                          <td>{item.gstPercent}%</td>
                          <td style={{ color:"var(--green)", fontFamily:"'DM Mono',monospace" }}>{fmt(sub + gstAmt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}

        {!loading && filtered.length > 0 && (
          <div style={{ textAlign:"center", color:"var(--text3)", fontSize:12, marginTop:14 }}>
            Showing {filtered.length} of {docs.length} documents
          </div>
        )}
      </div>
    </div>
  );
}
