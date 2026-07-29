// src/components/ShareDialog.jsx
import React, { useState, useEffect } from 'react';

export default function ShareDialog({ activeFile, tokenRef, onClose }) {
  const [emailKeyword, setEmailKeyword] = useState("");
  const [matchingUsers, setMatchingUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [permissionRole] = useState("view");
  const [statusLog, setStatusLog] = useState("");

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

  useEffect(() => {
    if (emailKeyword.trim().length > 2) {
      executeUserSearch();
    } else {
      setMatchingUsers([]);
    }
  }, [emailKeyword]);

  const executeUserSearch = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/share/search-users?query=${emailKeyword}`, {
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      const items = await res.json();
      setMatchingUsers(items);
    } catch (err) {
      console.error(err);
    }
  };

  const dispatchPrivateShareKeys = async () => {
    if (!selectedUser) return;
    setStatusLog("Generating permission keys...");
    try {
      const res = await fetch(`${BACKEND_URL}/api/share/file`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${tokenRef}`
        },
        body: JSON.stringify({
          fileId: activeFile._id,
          targetUserId: selectedUser._id,
          permission: permissionRole
        })
      });
      const output = await res.json();
      if (res.ok) {
        setStatusLog(`✅ File shared cleanly with ${selectedUser.email}`);
        setSelectedUser(null);
        setEmailKeyword("");
      } else {
        setStatusLog(`⚠️ ${output.error}`);
      }
    } catch (err) {
      setStatusLog("Network request processing failure.");
    }
  };
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, fontFamily: 'sans-serif' }}>
      <div style={{ background: '#fff', padding: '28px', borderRadius: '12px', width: '100%', maxWidth: '440px', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', textAlign: 'left' }}>
        <h3 style={{ margin: '0 0 6px 0' }}>🔗 Security Settings: {activeFile.name}</h3>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '20px' }}>Configure peer authorizations or activate global link mirroring pipelines.</p>

        {/* PRIVATE PEER USER ACCESS SEARCH CONTROLS */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#444' }}>Target User Access Email</label>
          <input type="text" value={emailKeyword} onChange={(e) => setEmailKeyword(e.target.value)} placeholder="Type user account email..." style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />

          {matchingUsers.length > 0 && (
            <div style={{ background: '#f8f9fa', border: '1px solid #ddd', borderRadius: '6px', marginTop: '4px', maxHeight: '120px', overflowY: 'auto' }}>
              {matchingUsers.map(u => (
                <div key={u._id} onClick={() => { setSelectedUser(u); setMatchingUsers([]); }} style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #eee', fontSize: '13px' }}>
                  👤 <strong>{u.name}</strong> ({u.email})
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedUser && (
          <div style={{ background: '#edf2ff', border: '1px solid #bac8ff', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
            <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#2b3a42' }}>Granting workspace access to: <strong>{selectedUser.email}</strong></p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={dispatchPrivateShareKeys} style={{ padding: '6px 14px', background: '#0070f3', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Authorize User</button>
            </div>
          </div>
        )}

        {statusLog && <p style={{ fontSize: '12px', background: '#f1f3f5', padding: '8px', borderRadius: '4px', margin: '0 0 16px 0', color: '#555' }}>{statusLog}</p>}

        <button onClick={onClose} style={{ width: '100%', padding: '10px', background: '#fff', border: '1px solid #ccc', color: '#333', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>
          Close Panel
        </button>
      </div>
    </div>
  );
}