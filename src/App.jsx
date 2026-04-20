// src/App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Dashboard from "./pages/Dashboard.jsx";
import CreateDoc from "./pages/CreateDoc.jsx";
import History from "./pages/History.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000, style: { background: "#0f172a", color: "#f1f5f9", border: "1px solid #1e3a5f", borderRadius: "8px", fontSize: "13px" } }} />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/create/:type" element={<CreateDoc />} />
        <Route path="/history" element={<History />} />
      </Routes>
    </BrowserRouter>
  );
}
