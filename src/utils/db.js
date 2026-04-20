// src/utils/db.js
import { collection, addDoc, getDocs, query, orderBy, where } from "firebase/firestore";
import { db } from "../firebase";

const COL = "documents";

export const getNextInvoiceNumber = async () => {
  try {
    const q = query(collection(db, COL), where("type", "==", "invoice"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    if (snap.empty) return "INV-001";
    const nums = snap.docs.map(d => parseInt((d.data().invoiceNumber || "INV-000").replace("INV-", ""), 10)).filter(n => !isNaN(n));
    return `INV-${String(Math.max(...nums, 0) + 1).padStart(3, "0")}`;
  } catch {
    return `INV-${Date.now().toString().slice(-4)}`;
  }
};

export const saveDocument = async (data) => {
  const ref = await addDoc(collection(db, COL), { ...data, createdAt: new Date().toISOString() });
  return ref.id;
};

export const getAllDocuments = async () => {
  const q = query(collection(db, COL), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};
