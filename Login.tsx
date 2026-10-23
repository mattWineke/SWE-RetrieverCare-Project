import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = () => {
    // login() returns true/false (see AuthContext). Real authentication replaces this later.
    if (login(email, password)) navigate("/dashboard");
    else setError("Email or password is incorrect.");
  };

  const field = { marginBottom: 10, padding: 8, width: 220 };

  return (
    <div style={{ height: "100vh", display: "flex", justifyContent: "center", alignItems: "center", flexDirection: "column", background: "#f7f7f7" }}>
      <h2>Retriever CARE — Demo Login</h2>
      <input type="email" aria-label="Email" autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={field} />
      <input
        type="password" aria-label="Password" autoComplete="current-password" placeholder="Password" value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleLogin()}
        style={field}
      />
      {error && <p style={{ color: "#c0392b", margin: "0 0 10px" }}>{error}</p>}
      <button onClick={handleLogin} style={{ padding: "8px 20px" }}>Login</button>
      <p className="auth-note">Demo only. Client-side role simulation is NOT secure authentication. Never use real student records.</p>
      <p style={{ fontSize: 12, color: "#666", marginTop: 20 }}>
        Demo accounts: admin@umbc.edu / admin123, staff@umbc.edu / staff123, leader@umbc.edu / leader123
      </p>
    </div>
  );
};

export default Login;
