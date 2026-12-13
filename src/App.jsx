import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import RoomDetail from "./pages/RoomDetail.jsx";

export default function App() {
  return (
    <BrowserRouter basename="/SECS-Room-Condition-Monitoring-Dashboard">
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/details" element={<RoomDetail />} />
      </Routes>
    </BrowserRouter>
  );
}