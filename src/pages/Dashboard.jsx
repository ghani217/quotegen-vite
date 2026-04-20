// src/pages/Dashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllDocuments } from "../utils/db";
import { COMPANY, fmtDate } from "../utils/config";

export default function Dashboard() {
  const nav = useNavigate();
  const [stats, setStats] = useState({ invoices: 0, quotations: 0, total: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllDocuments()
      .then(docs => {
        setStats({
          invoices: docs.filter(d => d.type === "invoice").length,
          quotations: docs.filter(d => d.type === "quotation").length,
          total: docs.reduce((s, d) => s + (d.grandTotal || 0), 0)
        });
        setRecent(docs.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const fmtMoney = n => `₹${parseFloat(n||0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}`;

  return (
    <div className="page">
      <div className="topbar">
        <div className="topbar-inner">
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:34, height:34, background:"#1e3a5f", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>📄</div>
            <div>
              <div style={{ fontSize:14, fontWeight:700 }}>{COMPANY.name}</div>
              <div style={{ fontSize:11, color:"var(--text3)" }}>Billing Dashboard</div>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={() => nav("/history")}>📋 History</button>
        </div>
      </div>

      <div className="content">
        <div style={{ marginBottom:24 }}>
          <h2 style={{ fontSize:24, fontWeight:700, marginBottom:4 }}>Good day! 👋</h2>
          <p style={{ color:"var(--text2)", fontSize:14 }}>Create professional quotations and invoices in seconds.</p>
        </div>

        {/* Action Cards */}
        <div className="action-cards">
          <button className="action-card" onClick={() => nav("/create/quotation")}>
            <div className="aic" style={{ background:"rgba(59,130,246,0.15)", color:"#3b82f6" }}>📝</div>
            <h3>Create Quotation</h3>
            <p>Generate a price quote for a customer</p>
          </button>
          <button className="action-card" onClick={() => nav("/create/invoice")}>
            <div className="aic" style={{ background:"rgba(139,92,246,0.15)", color:"#8b5cf6" }}>🧾</div>
            <h3>Create Invoice</h3>
            <p>Issue an official invoice with GST</p>
          </button>
          <button className="action-card" onClick={() => nav("/history")}>
            <div className="aic" style={{ background:"rgba(16,185,129,0.15)", color:"#10b981" }}>📋</div>
            <h3>View History</h3>
            <p>Browse all past quotes and invoices</p>
          </button>
        </div>

        {/* Stats */}
        <div className="grid3" style={{ marginBottom:18 }}>
          <div className="stat-card"><div className="stat-ico">🧾</div><div className="stat-val">{loading ? "—" : stats.invoices}</div><div className="stat-lbl">Invoices</div></div>
          <div className="stat-card"><div className="stat-ico">📝</div><div className="stat-val">{loading ? "—" : stats.quotations}</div><div className="stat-lbl">Quotations</div></div>
          <div className="stat-card"><div className="stat-ico">💰</div><div className="stat-val">{loading ? "—" : fmtMoney(stats.total)}</div><div className="stat-lbl">Total Billed</div></div>
        </div>

        {/* Recent */}
        {recent.length > 0 && (
          <div className="card">
            <div className="card-title">Recent Activity</div>
            {recent.map(d => (
              <div key={d.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderBottom:"1px solid var(--border)", flexWrap:"wrap", gap:8 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span className={`badge badge-${d.type}`}>{d.type}</span>
                  <span style={{ fontWeight:600, fontSize:14 }}>{d.customer?.name}</span>
                  {d.invoiceNumber && <span style={{ color:"var(--text3)", fontSize:12 }}>• {d.invoiceNumber}</span>}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                  <span style={{ fontFamily:"'DM Mono',monospace", color:"var(--green)", fontWeight:600, fontSize:13 }}>{fmtMoney(d.grandTotal)}</span>
                  <span style={{ color:"var(--text3)", fontSize:12 }}>{fmtDate(d.date || d.createdAt)}</span>
                </div>
              </div>
            ))}
            <button className="btn btn-secondary" style={{ marginTop:14, width:"100%" }} onClick={() => nav("/history")}>View All →</button>
          </div>
        )}
      </div>
    </div>
  );
}
