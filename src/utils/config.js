// src/utils/config.js
export const COMPANY = {
  name: " Matrix Exports",
  address: "42, Brigade Road, Bengaluru, Karnataka - 560001",
  phone: "9900066253",
  email: "matrixexports.procurement@gmail.com",
  gst: "29ABFFM0637H1Z8",
  website: "https://www.matrixexports.net/",
  bank: { name: " ICICI Bank", account: "723105000118", ifsc: "ICIC0007231", branch: "Jayanagar, Bengaluru" }
};

export const GST_OPTIONS = [0, 5, 12, 18, 28];

export const fmt = (n) =>
  `Rs. ${parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtDate = (str) =>
  str ? new Date(str).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const lineTotal = (item) => {
  const sub = (parseFloat(item.qty) || 0) * (parseFloat(item.price) || 0);
  return sub + (sub * (parseFloat(item.gstPercent) || 0)) / 100;
};

export const calcTotals = (items) => {
  let subtotal = 0, gstTotal = 0;
  items.forEach(item => {
    const sub = (parseFloat(item.qty) || 0) * (parseFloat(item.price) || 0);
    subtotal += sub;
    gstTotal += (sub * (parseFloat(item.gstPercent) || 0)) / 100;
  });
  return {
    subtotal: +subtotal.toFixed(2),
    gstTotal: +gstTotal.toFixed(2),
    grandTotal: +(subtotal + gstTotal).toFixed(2)
  };
};
