import React from "react";
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import RequireRole from "./auth/RequireRole";
import Layout from "./components/Layout";
import Login from "./Login";
import Dashboard from "./Dashboard";
import Stories from "./Stories";
import DataEntry from "./DataEntry";
import Message from "./Message";

const App: React.FC = () => (
  <AuthProvider>
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* Everything inside here shows the sidebar (Layout). */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<RequireRole allow={["admin", "staff", "leader"]}><Dashboard /></RequireRole>} />
          <Route path="/stories" element={<RequireRole allow={["admin", "staff"]}><Stories /></RequireRole>} />
          <Route path="/data-entry" element={<RequireRole allow={["admin", "staff"]}><DataEntry /></RequireRole>} />
          <Route path="/messages" element={<RequireRole allow={["admin", "staff"]}><Message /></RequireRole>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </AuthProvider>
);

export default App;
