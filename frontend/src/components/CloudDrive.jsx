// src/components/CloudDrive.jsx
import React, { useState, useEffect, useContext } from 'react';
import ShareDialog from './ShareDialog';
import ActivityLog from './ActivityLog';
import Dashboard from './Dashboard';
import { AuthContext } from '../context/AuthContext';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

function SharedWithMe({ tokenRef, onRefreshRequired }) {
  const [sharedFeedsList, setSharedFeedsList] = useState([]);

  useEffect(() => {
    if (tokenRef) {
      fetchInboundSharedFeed();
    }
  }, [tokenRef]);

  const fetchInboundSharedFeed = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/share/shared-with-me`, {
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      const data = await res.json();
      setSharedFeedsList(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSharedDownload = async (fileId, filename) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/files/download/${fileId}`, {
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });

      if (!response.ok) throw new Error("Unauthorized or file not found.");

      const fileBlob = await response.blob();
      const clientDownloadUrl = window.URL.createObjectURL(fileBlob);
      const tempAnchorElement = document.createElement('a');
      tempAnchorElement.href = clientDownloadUrl;
      tempAnchorElement.download = filename;
      document.body.appendChild(tempAnchorElement);
      tempAnchorElement.click();
      document.body.removeChild(tempAnchorElement);
    } catch (err) {
      alert(`Download Failed: ${err.message}`);
    }
  };

  const handleRemoveSharedConnection = async (shareId) => {
    if (!confirm("Remove this shared file link reference from your workspace view?")) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/share/revoke/${shareId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${tokenRef}` }
      });
      if (res.ok) {
        fetchInboundSharedFeed();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ textAlign: 'left', marginTop: '20px' }}>
      <h4 style={{ margin: '0 0 12px 0', color: '#333', borderBottom: '2px solid #0070f3', paddingBottom: '6px' }}>
        👥 Shared With Me Workspace
      </h4>
      {sharedFeedsList.length === 0 ? (
        <p style={{ color: '#999', fontSize: '14px', fontStyle: 'italic', padding: '20px 0', textAlign: 'center', border: '1px dashed #eee', borderRadius: '8px' }}>
          No incoming file permissions shared with you yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {sharedFeedsList.map(item => (
            <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8f9fa', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e9ecef' }}>
              <div>
                <span style={{ fontWeight: '600', display: 'block', color: '#333', fontSize: '14px' }}>📄 {item.file?.name}</span>
                <span style={{ fontSize: '11px', color: '#666' }}>Shared By: <strong>{item.sharedBy?.name}</strong> ({item.sharedBy?.email})</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => handleSharedDownload(item.file?._id, item.file?.name)}
                  style={{ padding: '6px 12px', background: '#fff', border: '1px solid #28a745', color: '#28a745', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                >
                  📥 Download
                </button>
                <span style={{ fontSize: '11px', background: item.permission === 'edit' ? '#fff3cd' : '#e2f0d9', color: item.permission === 'edit' ? '#856404' : '#385723', padding: '6px 10px', borderRadius: '4px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  🔑 {item.permission}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CloudDrive() {
  const { accessToken, user, logout } = useContext(AuthContext);

  const [currentFolderId, setCurrentFolderId] = useState("root");
  const [viewMode, setViewMode] = useState("drive");
  const [explorerFolders, setExplorerFolders] = useState([]);
  const [explorerFiles, setExplorerFiles] = useState([]);
  const [breadcrumbTrack, setBreadcrumbTrack] = useState([]);

  const [newFolderName, setNewFolderName] = useState("");
  const [fileToUpload, setFileToUpload] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [operationLog, setOperationLog] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const [fileForSharingModal, setFileForSharingModal] = useState(null);

  useEffect(() => {
    if (accessToken) {
      syncExplorerContents();
    }
  }, [currentFolderId, accessToken]);

  const syncExplorerContents = async () => {
    try {
      setOperationLog("Syncing directory tree structure...");
      const response = await fetch(`${BACKEND_URL}/api/folders/${currentFolderId}/content`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });
      const data = await response.json();
      setExplorerFolders(data.folders || []);
      setExplorerFiles(data.files || []);

      if (currentFolderId !== "root") {
        const breadcrumbRes = await fetch(`${BACKEND_URL}/api/folders/${currentFolderId}/breadcrumb`, {
          headers: { "Authorization": `Bearer ${accessToken}` }
        });
        const breadcrumbData = await breadcrumbRes.json();
        setBreadcrumbTrack(breadcrumbData || []);
      } else {
        setBreadcrumbTrack([]);
      }
      setOperationLog("");
    } catch (err) {
      setOperationLog("Directory sync failed.");
      console.error(err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setIsSearching(false);
      syncExplorerContents();
      return;
    }
    try {
      setIsSearching(true);
      setOperationLog("Searching workspace...");
      const response = await fetch(`${BACKEND_URL}/api/files/search?q=${searchQuery}`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });
      const data = await response.json();
      setExplorerFolders(data.folders || []);
      setExplorerFiles(data.files || []);
      setOperationLog("");
    } catch (err) {
      console.error(err);
      setOperationLog("Search failed.");
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
    syncExplorerContents();
  };

  const triggerFolderCreation = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/folders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          name: newFolderName,
          parentFolder: currentFolderId === "root" ? null : currentFolderId
        })
      });
      if (response.ok) {
        setNewFolderName("");
        syncExplorerContents();
      } else {
        const errorData = await response.json();
        alert(errorData.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChunkedIngestion = async () => {
    if (!fileToUpload) return alert("Please select a target file first.");
    setOperationLog("Spawning partition ingestion streams...");
    setUploadProgress(1);

    try {
      const CHUNK_SIZE = 5 * 1024 * 1024;
      const totalChunks = Math.ceil(fileToUpload.size / CHUNK_SIZE);

      const startRes = await fetch(`${BACKEND_URL}/api/upload/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          filename: fileToUpload.name,
          fileSize: fileToUpload.size,
          totalChunks,
          folder: currentFolderId === "root" ? null : currentFolderId
        })
      });
      const { uploadId } = await startRes.json();

      for (let index = 0; index < totalChunks; index++) {
        const start = index * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, fileToUpload.size);
        const chunkBlob = fileToUpload.slice(start, end);

        const form = new FormData();
        form.append("chunk", chunkBlob);
        form.append("uploadId", uploadId);
        form.append("chunkIndex", index);

        await fetch(`${BACKEND_URL}/api/upload/chunk`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${accessToken}` },
          body: form
        });

        setUploadProgress(Math.round(((index + 1) / totalChunks) * 100));
      }

      await fetch(`${BACKEND_URL}/api/upload/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({ uploadId })
      });

      setFileToUpload(null);
      setUploadProgress(0);
      setOperationLog("Asset ingestion process complete!");
      syncExplorerContents();
    } catch (err) {
      setOperationLog(`Ingestion interrupted: ${err.message}`);
      setUploadProgress(0);
    }
  };

  const handleRenameFile = async (fileId, currentName) => {
    const newName = prompt("Enter new file name:", currentName);
    if (!newName || newName === currentName) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/files/${fileId}/rename`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({ name: newName })
      });

      if (res.ok) {
        syncExplorerContents();
      } else {
        const errorData = await res.json();
        alert(errorData.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!confirm("Are you sure you want to permanently delete this file?")) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/files/${fileId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${accessToken}` }
      });

      if (res.ok) {
        syncExplorerContents();
      } else {
        const errorData = await res.json();
        alert(errorData.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRenameFolder = async (folderId, currentName) => {
    const newName = prompt("Enter new folder name:", currentName);
    if (!newName || newName === currentName) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/folders/${folderId}/rename`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({ name: newName })
      });

      if (res.ok) {
        syncExplorerContents();
      } else {
        const errorData = await res.json();
        alert(errorData.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const triggerDeleteFolder = async (folderId) => {
    if (!confirm("Are you sure you want to delete this folder and all its contents?")) return;
    try {
      await fetch(`${BACKEND_URL}/api/folders/${folderId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${accessToken}` }
      });
      syncExplorerContents();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">

      <div className="glass-panel" style={{ padding: '30px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #E2E8F0', paddingBottom: '20px', marginBottom: '24px' }}>
          <div style={{ textAlign: 'left' }}>
            <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '26px', fontWeight: '700' }}>☁️ Cloud Workspace</h2>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Active Tenant: <strong style={{ color: 'var(--primary)' }}>{user?.email}</strong></span>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => setViewMode(viewMode === "drive" ? "monitoring" : "drive")} 
              className="btn btn-primary"
            >
              {viewMode === "drive" ? "📊 System Health" : "📁 Return to Drive"}
            </button>
            <button onClick={logout} className="btn btn-outline" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>Disconnect</button>
          </div>
        </div>

        {viewMode === "monitoring" ? (
          <Dashboard tokenRef={accessToken} />
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#F8FAFC', padding: '12px 20px', borderRadius: '12px', marginBottom: '24px', fontSize: '15px' }}>
          <span
            onClick={() => setCurrentFolderId("root")}
            style={{ cursor: 'pointer', color: currentFolderId === "root" ? 'var(--text-main)' : 'var(--info)', fontWeight: currentFolderId === "root" ? '700' : '500' }}
          >
            📁 Home
          </span>
          {breadcrumbTrack.map((crumb) => (
            <React.Fragment key={crumb._id}>
              <span style={{ color: '#94A3B8' }}>/</span>
              <span
                onClick={() => setCurrentFolderId(crumb._id)}
                style={{ cursor: 'pointer', color: currentFolderId === crumb._id ? 'var(--text-main)' : 'var(--info)', fontWeight: currentFolderId === crumb._id ? '700' : '500' }}
              >
                {crumb.name}
              </span>
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <input 
            type="text" 
            placeholder="🔍 Search files and folders globally..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="input-field" 
            style={{ flex: 1, padding: '12px 16px', fontSize: '15px' }} 
          />
          <button type="submit" className="btn btn-primary" style={{ padding: '0 24px' }}>
            {isSearching ? "Searching..." : "Search"}
          </button>
          {isSearching && (
            <button type="button" onClick={clearSearch} className="btn btn-outline" style={{ padding: '0 24px' }}>
              Clear
            </button>
          )}
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '30px' }}>
          <form onSubmit={triggerFolderCreation} style={{ background: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0', display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <label className="form-label">Create Virtual Folder</label>
              <input type="text" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Folder Title..." className="input-field" />
            </div>
            <button type="submit" className="btn btn-secondary">Add Folder</button>
          </form>

          <div style={{ background: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0', display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <label className="form-label">Ingest File Into Directory</label>
              <input type="file" onChange={(e) => setFileToUpload(e.target.files[0])} className="input-field" style={{ padding: '9px 16px', background: 'white' }} />
            </div>
            <button onClick={handleChunkedIngestion} disabled={!fileToUpload} className="btn btn-primary">Upload File</button>
          </div>
        </div>

        {operationLog && <div className="alert-box alert-info animate-fade-in" style={{ textAlign: 'left' }}>ℹ️ {operationLog}</div>}

        {uploadProgress > 0 && (
          <div style={{ marginTop: '20px', marginBottom: '30px', textAlign: 'left' }} className="animate-fade-in">
            <div style={{ background: '#E2E8F0', borderRadius: '8px', height: '14px', width: '100%', overflow: 'hidden' }}>
              <div style={{ background: 'var(--primary)', height: '100%', width: `${uploadProgress}%`, transition: 'width 0.2s ease-out' }}></div>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--primary)', display: 'block', marginTop: '8px', textAlign: 'right' }}>{uploadProgress}% Uploaded</span>
          </div>
        )}

            {/* Directory Listings */}
            <div style={{ marginTop: '30px' }}>
              <h4 style={{ margin: '0 0 16px 0', color: 'var(--text-main)', fontSize: '20px', textAlign: 'left', borderBottom: '2px solid #E2E8F0', paddingBottom: '12px' }}>
                📁 Directory Listings
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {explorerFolders.length === 0 && explorerFiles.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', background: '#F8FAFC', borderRadius: '12px', fontSize: '15px', fontWeight: '500' }}>
                    This folder directory is completely empty.
                  </p>
                )}

                {explorerFolders.map((f) => (
                  <div key={f._id} className="folder-item animate-fade-in">
                    <span
                      onClick={() => setCurrentFolderId(f._id)}
                      style={{ cursor: 'pointer', color: 'var(--text-main)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '16px' }}
                    >
                      <span style={{ fontSize: '20px' }}>📁</span> {f.name}
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleRenameFolder(f._id, f.name)} className="btn btn-outline btn-sm">✏️ Rename</button>
                      <button onClick={() => triggerDeleteFolder(f._id)} className="btn btn-danger btn-sm">❌ Delete</button>
                    </div>
                  </div>
                ))}

                {explorerFiles.map((fileItem) => (
                  <div key={fileItem._id} className="file-item animate-fade-in">
                    <span style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '16px', fontWeight: '500' }}>
                      <span style={{ fontSize: '20px' }}>📄</span> {fileItem.name}
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'normal' }}>({Math.round(fileItem.size / 1024)} KB)</span>
                    </span>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        onClick={() => setFileForSharingModal(fileItem)}
                        className="btn btn-info btn-sm"
                      >
                        🔗 Share
                      </button>
                      <button onClick={() => handleRenameFile(fileItem._id, fileItem.name)} className="btn btn-outline btn-sm">✏️ Rename</button>
                      <button onClick={() => handleDeleteFile(fileItem._id)} className="btn btn-danger btn-sm">❌ Delete</button>
                      <span className="badge badge-success">Stored</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {viewMode === "drive" && (
        <div className="glass-panel" style={{ padding: '30px' }}>
          <SharedWithMe tokenRef={accessToken} />
          <ActivityLog tokenRef={accessToken} />
        </div>
      )}

      {fileForSharingModal && (
        <ShareDialog
          activeFile={fileForSharingModal}
          tokenRef={accessToken}
          onClose={() => setFileForSharingModal(null)}
        />
      )}

    </div>
  );
}