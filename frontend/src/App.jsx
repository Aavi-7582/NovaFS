// src/App.jsx
import React, { useState, useEffect, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext';
import CloudDrive from './components/CloudDrive';
import { api } from './services/authService';

function AppContent() {
  const { accessToken, login, loading } = useContext(AuthContext);

  // Routing & View Tab States
  const [authViewTab, setAuthViewTab] = useState("login");

  // Registration Form States
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Shared UI Status Trackers
  const [localEmail, setLocalEmail] = useState("");
  const [localPassword, setLocalPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  // Form Submissions
  const executeLoginSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage("");
    setIsProcessing(true);
    const result = await login(localEmail, localPassword);
    setIsProcessing(false);
    if (!result.success) {
      setStatusMessage(`⚠️ ${result.message}`);
    } else {
      setLocalEmail("");
      setLocalPassword("");
    }
  };

  const executeRegisterSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage("");
    setIsProcessing(true);
    try {
      const response = await api.post("/register", {
        name: regName,
        email: regEmail,
        password: regPassword
      });
      if (response.status === 201 || response.data?.success) {
        setStatusMessage("✅ Account created successfully! Please switch to login.");
        setRegEmail("");
        setRegPassword("");
        setRegName("");
        setAuthViewTab("login");
      }
    } catch (err) {
      setStatusMessage(`⚠️ Registration Failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Global Auth Loading Screen Check
  if (loading) {
    return (
      <div className="auth-container">
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center' }}>
          <p style={{ color: 'var(--primary)', fontWeight: 'bold', margin: 0, fontSize: '18px' }} className="animate-fade-in">
            <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', marginRight: '8px' }}>🔄</span>
            Resyncing Distributed Security Session...
          </p>
        </div>
      </div>
    );
  }

  // Logged In Dashboard Route
  if (accessToken) {
    return <CloudDrive />;
  }

  // Default Login/Register Screen View
  return (
    <div className="auth-container animate-fade-in">
      <div className="glass-panel auth-box">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>☁️</div>
          <h2 style={{ margin: '0 0 8px 0', color: 'var(--text-main)', fontSize: '28px', fontWeight: '700' }}>CloudStorage</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '15px' }}>Secure distributed asset management</p>
        </div>

        <div className="tabs-container">
          <button
            onClick={() => { setAuthViewTab("login"); setStatusMessage(""); }}
            className={`tab-btn ${authViewTab === "login" ? "active" : ""}`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setAuthViewTab("register"); setStatusMessage(""); }}
            className={`tab-btn ${authViewTab === "register" ? "active" : ""}`}
          >
            Create Account
          </button>
        </div>

        {statusMessage && (
          <div className={`alert-box ${statusMessage.startsWith("✅") ? "alert-success" : "alert-error"}`}>
            {statusMessage}
          </div>
        )}

        {authViewTab === "login" ? (
          <form onSubmit={executeLoginSubmit} className="animate-fade-in">
            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">Email Address</label>
              <input type="email" value={localEmail} onChange={(e) => setLocalEmail(e.target.value)} required placeholder="name@domain.com" className="input-field" />
            </div>
            <div style={{ marginBottom: '28px' }}>
              <label className="form-label">Password</label>
              <input type="password" value={localPassword} onChange={(e) => setLocalPassword(e.target.value)} required placeholder="••••••••" className="input-field" />
            </div>
            <button type="submit" disabled={isProcessing} className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '16px' }}>
              {isProcessing ? "Authorizing..." : "Secure Login"}
            </button>
          </form>
        ) : (
          <form onSubmit={executeRegisterSubmit} className="animate-fade-in">
            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">Full Name</label>
              <input type="text" value={regName} onChange={(e) => setRegName(e.target.value)} required placeholder="Alex Mercer" className="input-field" />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">Email Address</label>
              <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required placeholder="newuser@domain.com" className="input-field" />
            </div>
            <div style={{ marginBottom: '28px' }}>
              <label className="form-label">Create Password</label>
              <input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required placeholder="Minimum 6 characters" className="input-field" />
            </div>
            <button type="submit" disabled={isProcessing} className="btn btn-secondary" style={{ width: '100%', padding: '14px', fontSize: '16px' }}>
              {isProcessing ? "Registering..." : "Register Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}