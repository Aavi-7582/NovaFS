import React, { useState, useEffect } from 'react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function ActivityLog({ tokenRef }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tokenRef) {
      fetchLogs();
    }
  }, [tokenRef]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BACKEND_URL}/api/activity`, {
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch activity logs:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '30px', textAlign: 'left', fontFamily: 'inherit' }} className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #E2E8F0', paddingBottom: '12px', margin: '0 0 16px 0' }}>
        <h3 style={{ color: 'var(--text-main)', fontSize: '20px', margin: 0 }}>
          📊 System Activity Logs
        </h3>
        <button onClick={fetchLogs} className="btn btn-outline btn-sm">
          🔄 Refresh
        </button>
      </div>
      
      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>Loading logs...</p>
      ) : logs.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', fontWeight: '500', background: '#F8FAFC', padding: '30px', textAlign: 'center', borderRadius: '12px' }}>
          No activity logs found.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' }}>
          {logs.map((log) => (
            <div key={log._id} style={{ background: '#fff', border: '1px solid #E2E8F0', padding: '12px 16px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontWeight: '600', color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>
                  {log.action ? log.action.replace(/_/g, ' ') : "ACTION"}
                </span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block' }}>
                  {log.details}
                </span>
                <span style={{ fontSize: '11px', color: '#94A3B8', display: 'block', marginTop: '6px' }}>
                  👤 {log.user?.email || "Unknown User"}
                </span>
              </div>
              <span style={{ fontSize: '12px', color: '#64748B', whiteSpace: 'nowrap' }}>
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
