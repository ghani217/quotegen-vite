// src/pages/CreateDoc.jsx
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { saveDocument, getNextInvoiceNumber } from "../utils/db";
import { generatePDF } from "../utils/pdf";
import { GST_OPTIONS, fmt, lineTotal, calcTotals } from "../utils/config";

const emptyCustomer = () => ({ name: "", address: "", phone: "", gst: "" });
const emptyItem = () => ({ id: Date.now(), name: "", qty: 1, price: "", gstPercent: 18 });

export default function CreateDoc() {
  const nav = useNavigate();
  const { type } = useParams();
  const isInvoice = type === "invoice";

  const [customer, setCustomer] = useState(emptyCustomer());
  const [items, setItems] = useState([emptyItem()]);
  const [invoiceNumber, setInvoiceNumber] = useState("INV-001");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isInvoice) getNextInvoiceNumber().then(setInvoiceNumber).catch(console.error);
  }, [isInvoice]);

  const { subtotal, gstTotal, grandTotal } = calcTotals(items);

  const setCust = (field, val) => {
    setCustomer(p => ({ ...p, [field]: val }));
    setErrors(p => ({ ...p, [`c_${field}`]: false }));
  };

  const setItem = (id, field, val) => {
    setItems(p => p.map(i => i.id === id ? { ...i, [field]: val } : i));
    setErrors(p => ({ ...p, [`i_${id}_${field}`]: false }));
  };

  const addItem = () => setItems(p => [...p, emptyItem()]);
  const removeItem = (id) => {
    if (items.length === 1) { toast.error("Need at least one item"); return; }
    setItems(p => p.filter(i => i.id !== id));
  };

  const validate = () => {
    const e = {};
    if (!customer.name.trim()) e.c_name = true;
    if (!customer.address.trim()) e.c_address = true;
    if (!customer.phone.trim()) e.c_phone = true;
    items.forEach(i => {
      if (!i.name.trim()) e[`i_${i.id}_name`] = true;
      if (!i.qty || i.qty <= 0) e[`i_${i.id}_qty`] = true;
      if (!i.price || i.price <= 0) e[`i_${i.id}_price`] = true;
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildData = () => ({
    type, customer,
    items: items.map(i => ({ name: i.name, qty: +i.qty, price: +i.price, gstPercent: +i.gstPercent })),
    subtotal, gstTotal, grandTotal, date,
    ...(isInvoice && { invoiceNumber })
  });

  const handleSave = async () => {
    if (!validate()) { toast.error("Please fill all required fields"); return; }
    setSaving(true);
    try { await saveDocument(buildData()); toast.success("Saved successfully!"); }
    catch { toast.error("Save failed — check Firebase config"); }
    finally { setSaving(false); }
  };

  const handlePDF = () => {
    if (!validate()) { toast.error("Please fill all required fields"); return; }
    generatePDF(buildData(), type);
    toast.success("PDF downloaded!");
  };

  const handleBoth = async () => {
    if (!validate()) { toast.error("Please fill all required fields"); return; }
    setSaving(true);
    try { await saveDocument(buildData()); }
    catch { toast.error("Firebase save failed, but PDF will still download"); }
    finally { generatePDF(buildData(), type); toast.success("Saved & PDF downloaded!"); setSaving(false); }
  };

  return (
    <div className="page">
      <div className="topbar">
        <div className="topbar-inner">
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <button className="back-btn" onClick={() => nav("/")}>← Back</button>
            <h1>{isInvoice ? "🧾 Create Invoice" : "📝 Create Quotation"}</h1>
          </div>
          {isInvoice && (
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:11, color:"var(--text3)" }}>Invoice No.</div>
              <div style={{ fontSize:16, fontWeight:700, color:"#a78bfa" }}>{invoiceNumber}</div>
            </div>
          )}
        </div>
      </div>

      <div className="content">
        {/* Date */}
        <div className="card">
          <div style={{ display:"flex", gap:20, flexWrap:"wrap", alignItems:"center" }}>
            <div className="fg" style={{ minWidth:190 }}>
              <label>{isInvoice ? "Invoice Date" : "Quotation Date"}</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            {isInvoice && (
              <div style={{ background:"rgba(139,92,246,0.1)", border:"1px solid rgba(139,92,246,0.2)", borderRadius:8, padding:"8px 14px", fontSize:13, color:"var(--text2)" }}>
                📌 Auto invoice number: <strong style={{ color:"#a78bfa" }}>{invoiceNumber}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Customer */}
        <div className="card">
          <div className="card-title">👤 Customer Details</div>
          <div className="grid2">
            <div className="fg">
              <label>Customer Name *</label>
              <input type="text" placeholder="e.g. Rahul Enterprises" value={customer.name} className={errors.c_name ? "err" : ""} onChange={e => setCust("name", e.target.value)} />
            </div>
            <div className="fg">
              <label>Phone Number *</label>
              <input type="tel" placeholder="+91 98765 43210" value={customer.phone} className={errors.c_phone ? "err" : ""} onChange={e => setCust("phone", e.target.value)} />
            </div>
            <div className="fg full">
              <label>Address *</label>
              <input type="text" placeholder="Full address with city and PIN" value={customer.address} className={errors.c_address ? "err" : ""} onChange={e => setCust("address", e.target.value)} />
            </div>
            <div className="fg">
              <label>GST Number (optional)</label>
              <input type="text" placeholder="29ABCDE1234F1Z5" value={customer.gst} onChange={e => setCust("gst", e.target.value.toUpperCase())} />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="card">
          <div className="card-title">📦 Items / Products</div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width:28 }}>#</th>
                  <th>Item Name</th>
                  <th style={{ width:65 }}>Qty</th>
                  <th style={{ width:110 }}>Price (₹)</th>
                  <th style={{ width:85 }}>GST %</th>
                  <th style={{ width:110 }}>Line Total</th>
                  <th style={{ width:40 }}></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ color:"var(--text3)", textAlign:"center" }}>{idx + 1}</td>
                    <td><input type="text" placeholder="Item description" value={item.name} className={errors[`i_${item.id}_name`] ? "err" : ""} onChange={e => setItem(item.id, "name", e.target.value)} /></td>
                    <td><input type="number" min="1" placeholder="1" value={item.qty} className={errors[`i_${item.id}_qty`] ? "err" : ""} onChange={e => setItem(item.id, "qty", e.target.value)} /></td>
                    <td><input type="number" min="0" step="0.01" placeholder="0.00" value={item.price} className={errors[`i_${item.id}_price`] ? "err" : ""} onChange={e => setItem(item.id, "price", e.target.value)} /></td>
                    <td>
                      <select value={item.gstPercent} onChange={e => setItem(item.id, "gstPercent", e.target.value)}>
                        {GST_OPTIONS.map(g => <option key={g} value={g}>{g}%</option>)}
                      </select>
                    </td>
                    <td className="right" style={{ color:"var(--green)" }}>{fmt(lineTotal(item))}</td>
                    <td><button className="btn btn-danger" onClick={() => removeItem(item.id)}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn btn-secondary" style={{ marginTop:10 }} onClick={addItem}>+ Add Item</button>

          {/* Totals */}
          <div className="totals">
            <div className="trow"><span className="lbl">Subtotal</span><span className="val">{fmt(subtotal)}</span></div>
            <div className="trow"><span className="lbl">GST Amount</span><span className="val">{fmt(gstTotal)}</span></div>
            <div className="trow grand"><span className="lbl">Grand Total</span><span className="val">{fmt(grandTotal)}</span></div>
          </div>
        </div>

        {/* Actions */}
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => nav("/")}>Cancel</button>
          <button className="btn btn-secondary" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "💾 Save Only"}</button>
          <button className="btn btn-secondary" onClick={handlePDF}>📄 Download PDF</button>
          <button className="btn btn-success" onClick={handleBoth} disabled={saving}>{saving ? "Processing..." : "✅ Save & Download PDF"}</button>
        </div>
      </div>
    </div>
  );
}
