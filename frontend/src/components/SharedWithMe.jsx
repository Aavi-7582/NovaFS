import React, { useState, useEffect } from 'react';

export default function SharedWithMe({ tokenRef }) {
  const [sharedFeedsList, setSharedFeedsList] = useState([]);
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

  useEffect(() => {
    fetchInboundSharedFeed();
  }, [tokenRef]);

  const fetchInboundSharedFeed = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/share/shared-with-me`, {
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      const data = await res.json();
      setSharedFeedsList(data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ marginTop: '10px', textAlign: 'left', fontFamily: 'inherit' }} className="animate-fade-in">
      <h3 style={{ borderBottom: '2px solid #E2E8F0', paddingBottom: '12px', color: 'var(--text-main)', fontSize: '20px', margin: '0 0 16px 0' }}>👥 Shared With Me</h3>
      {sharedFeedsList.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', fontWeight: '500', background: '#F8FAFC', padding: '30px', textAlign: 'center', borderRadius: '12px' }}>
          No incoming file permissions shared with you yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
          {sharedFeedsList.map(item => (
            <div key={item._id} className="file-item">
              <div>
                <span style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', fontSize: '16px' }}>
                  <span style={{ fontSize: '20px' }}>📄</span> {item.file?.name}
                </span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                  Shared By: <strong style={{ color: 'var(--primary)' }}>{item.sharedBy?.name}</strong> ({item.sharedBy?.email})
                </span>
              </div>
              <span className={`badge ${item.permission === 'edit' ? 'badge-warning' : 'badge-success'}`}>
                🔑 {item.permission}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}