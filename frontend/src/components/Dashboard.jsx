import React, { useState, useEffect } from 'react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function Dashboard({ tokenRef }) {
  const [healthData, setHealthData] = useState([]);
  const [metricsData, setMetricsData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [healthRes, metricsRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/storage/health`, { headers: { "Authorization": `Bearer ${tokenRef}` } }),
        fetch(`${BACKEND_URL}/api/storage/metrics`, { headers: { "Authorization": `Bearer ${tokenRef}` } })
      ]);

      if (healthRes.ok && metricsRes.ok) {
        setHealthData(await healthRes.json());
        setMetricsData(await metricsRes.json());
      }
    } catch (err) {
      console.error("Failed to fetch monitoring data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Optional: Poll every 10 seconds
    const interval = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(interval);
  }, [tokenRef]);

  const toggleNodeSimulation = async (nodeId, currentStatus) => {
    const action = currentStatus === "ONLINE" ? "fail" : "restore";
    try {
      await fetch(`${BACKEND_URL}/api/storage/nodes/${nodeId}/${action}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && !metricsData) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading system metrics...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ padding: '10px' }}>
      <h2 style={{ color: 'var(--text-main)', marginBottom: '24px' }}>📊 System Monitoring Dashboard</h2>
      
      {/* System Metrics Overview */}
      {metricsData && metricsData.system && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
          <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
            <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>Total Files</h4>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--text-main)' }}>{metricsData.system.totalFiles}</span>
          </div>
          <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
            <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>Healthy Files</h4>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--success)' }}>{metricsData.system.healthyFiles}</span>
          </div>
          <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
            <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>Corrupted Files</h4>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--danger)' }}>{metricsData.system.corruptedFiles}</span>
          </div>
          <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
            <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>Total Storage</h4>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--primary)' }}>{metricsData.system.totalStorageConsumedMB} MB</span>
          </div>
        </div>
      )}

      {/* Nodes Health & Metrics */}
      <h3 style={{ borderBottom: '2px solid #E2E8F0', paddingBottom: '12px', marginBottom: '20px' }}>Storage Nodes</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        {healthData.map(node => {
          const nodeMetric = metricsData?.nodes?.find(m => m.nodeId === node.nodeId);
          const isOnline = node.status === "ONLINE";
          
          return (
            <div key={node.nodeId} style={{ 
              background: '#F8FAFC', 
              padding: '20px', 
              borderRadius: '16px', 
              border: `2px solid ${isOnline ? '#28a745' : '#dc3545'}`,
              position: 'relative'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h4 style={{ margin: 0, fontSize: '18px' }}>🖥️ {node.nodeId}</h4>
                <span className={`badge ${isOnline ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '12px' }}>
                  {node.status}
                </span>
              </div>
              
              <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                <p style={{ margin: '4px 0' }}><strong>Path:</strong> {node.path}</p>
                {node.reason && <p style={{ margin: '4px 0', color: 'var(--danger)' }}><strong>Reason:</strong> {node.reason}</p>}
                {nodeMetric && (
                  <p style={{ margin: '4px 0' }}><strong>Storage Used:</strong> {nodeMetric.usedSpaceMB} MB</p>
                )}
              </div>

              <button 
                onClick={() => toggleNodeSimulation(node.nodeId, node.status)}
                className={`btn ${isOnline ? 'btn-danger' : 'btn-success'}`}
                style={{ width: '100%' }}
              >
                {isOnline ? "Simulate Failure" : "Restore Node"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
