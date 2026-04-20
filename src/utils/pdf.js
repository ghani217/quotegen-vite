// src/utils/pdf.js
import jsPDF from "jspdf";
import "jspdf-autotable";
import { COMPANY, fmt } from "./config";

export const generatePDF = (data, type) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const isInvoice = type === "invoice";
  const W = doc.internal.pageSize.getWidth();
  const M = 15;

  // Header bg
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, W, 45, "F");

  // Logo placeholder
  doc.setFillColor(59, 130, 246);
  doc.roundedRect(M, 8, 26, 26, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9); doc.setFont("helvetica", "bold");
  doc.text("LOGO", M + 13, 23, { align: "center" });

  // Company info
  doc.setFontSize(15); doc.setFont("helvetica", "bold");
  doc.text(COMPANY.name, M + 32, 18);
  doc.setFontSize(8); doc.setFont("helvetica", "normal");
  doc.setTextColor(148, 163, 184);
  doc.text(COMPANY.address, M + 32, 24);
  doc.text(`Ph: ${COMPANY.phone}  |  ${COMPANY.email}`, M + 32, 29);
  doc.text(`GSTIN: ${COMPANY.gst}`, M + 32, 34);

  // Doc type label
  doc.setTextColor(59, 130, 246);
  doc.setFontSize(20); doc.setFont("helvetica", "bold");
  doc.text(isInvoice ? "INVOICE" : "QUOTATION", W - M, 20, { align: "right" });
  doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(148, 163, 184);
  if (isInvoice) doc.text(`#${data.invoiceNumber}`, W - M, 28, { align: "right" });
  doc.text(`Date: ${new Date(data.date).toLocaleDateString("en-IN")}`, W - M, 34, { align: "right" });

  // Bill To
  let y = 54;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(M, y, 85, 38, 2, 2, "F");
  doc.setTextColor(100, 116, 139); doc.setFontSize(8); doc.setFont("helvetica", "bold");
  doc.text("BILL TO", M + 5, y + 7);
  doc.setTextColor(15, 23, 42); doc.setFontSize(11); doc.setFont("helvetica", "bold");
  doc.text(data.customer.name, M + 5, y + 15);
  doc.setFontSize(8); doc.setFont("helvetica", "normal"); doc.setTextColor(71, 85, 105);
  const addrLines = doc.splitTextToSize(data.customer.address, 75);
  doc.text(addrLines, M + 5, y + 21);
  doc.text(`Ph: ${data.customer.phone}`, M + 5, y + 21 + addrLines.length * 4.5);
  if (data.customer.gst) doc.text(`GSTIN: ${data.customer.gst}`, M + 5, y + 25 + addrLines.length * 4.5);

  // Items table
  y += 46;
  doc.autoTable({
    startY: y,
    columns: [
      { header: "#", dataKey: "i" },
      { header: "Item / Description", dataKey: "name" },
      { header: "Qty", dataKey: "qty" },
      { header: "Price", dataKey: "price" },
      { header: "GST%", dataKey: "gst" },
      { header: "GST Amt", dataKey: "gstAmt" },
      { header: "Total", dataKey: "total" }
    ],
    body: data.items.map((item, i) => {
      const sub = item.qty * item.price;
      const gstAmt = (sub * item.gstPercent) / 100;
      return { i: i + 1, name: item.name, qty: item.qty, price: fmt(item.price), gst: `${item.gstPercent}%`, gstAmt: fmt(gstAmt), total: fmt(sub + gstAmt) };
    }),
    margin: { left: M, right: M },
    styles: { fontSize: 8.5, cellPadding: 4, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 10, halign: "center" }, 2: { cellWidth: 14, halign: "center" }, 3: { halign: "right" }, 4: { cellWidth: 16, halign: "center" }, 5: { halign: "right" }, 6: { halign: "right" } }
  });

  // Totals
  const fy = doc.lastAutoTable.finalY + 5;
  const tx = W - M - 75;
  const drawRow = (lbl, val, yp, bold, highlight) => {
    if (highlight) { doc.setFillColor(15, 23, 42); doc.roundedRect(tx - 4, yp - 5, 78, 10, 1, 1, "F"); doc.setTextColor(255, 255, 255); }
    else doc.setTextColor(71, 85, 105);
    doc.setFontSize(bold ? 9.5 : 8.5); doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(lbl, tx + 4, yp);
    doc.text(val, W - M, yp, { align: "right" });
  };
  let ty = fy + 5;
  drawRow("Subtotal", fmt(data.subtotal), ty);
  ty += 8; drawRow("GST Amount", fmt(data.gstTotal), ty);
  ty += 8; drawRow("GRAND TOTAL", fmt(data.grandTotal), ty, true, true);

  // Bank details (invoice only)
  if (isInvoice) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(M, fy + 5, 78, 33, 2, 2, "F");
    doc.setTextColor(100, 116, 139); doc.setFontSize(8); doc.setFont("helvetica", "bold");
    doc.text("PAYMENT DETAILS", M + 5, fy + 13);
    doc.setFont("helvetica", "normal"); doc.setTextColor(30, 41, 59);
    doc.text(`Bank: ${COMPANY.bank.name}`, M + 5, fy + 20);
    doc.text(`A/C: ${COMPANY.bank.account}`, M + 5, fy + 26);
    doc.text(`IFSC: ${COMPANY.bank.ifsc}`, M + 5, fy + 32);
  }

  // Footer
  const pH = doc.internal.pageSize.getHeight();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, pH - 12, W, 12, "F");
  doc.setTextColor(148, 163, 184); doc.setFontSize(7);
  doc.text(`${COMPANY.name}  |  ${COMPANY.website}  |  ${COMPANY.phone}`, W / 2, pH - 5, { align: "center" });

  const filename = isInvoice
    ? `Invoice_${data.invoiceNumber}_${data.customer.name.replace(/\s+/g, "_")}.pdf`
    : `Quotation_${data.customer.name.replace(/\s+/g, "_")}.pdf`;
  doc.save(filename);
};
