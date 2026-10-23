import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import RequireRole from "./auth/RequireRole";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Stories from "./pages/Stories";
import DataEntry from "./pages/DataEntry";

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
        </Route>
      </Routes>
    </Router>
  </AuthProvider>
);

export default App;
