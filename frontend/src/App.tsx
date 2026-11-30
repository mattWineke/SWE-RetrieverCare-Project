import React from "react";
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import RequireRole from "./auth/RequireRole";
import Layout from "./components/Layout";
import Login from "./Login";
import Dashboard from "./Dashboard";
import Forecast from "./Forecast";
import Stories from "./Stories";
import DataEntry from "./DataEntry";
import AdminManagement from "./AdminManagement";

const App: React.FC = () => (
  <AuthProvider>
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<RequireRole allow={["admin", "staff", "leader"]}><Dashboard /></RequireRole>} />
          <Route path="/forecast" element={<RequireRole allow={["admin", "staff", "leader"]}><Forecast /></RequireRole>} />
          <Route path="/stories" element={<RequireRole allow={["admin", "staff"]}><Stories /></RequireRole>} />
          <Route path="/data-entry" element={<RequireRole allow={["admin", "staff"]}><DataEntry /></RequireRole>} />
          <Route path="/admin" element={<RequireRole allow={["admin"]}><AdminManagement /></RequireRole>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </AuthProvider>
);
export default App;
