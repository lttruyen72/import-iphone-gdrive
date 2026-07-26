import React, { useState, useEffect } from 'react';
import { Folder, FolderPlus, Check, X, HardDrive, RefreshCw } from 'lucide-react';
import { listDriveFolders, createDriveFolder, setStoredFolder } from '../services/googleDriveService';

export default function DriveFolderModal({ isOpen, onClose, onSelectFolder }) {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState({ id: 'root', name: 'My Drive (Thư mục gốc)' });
  const [newFolderName, setNewFolderName] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchFolders = async () => {
    setLoading(true);
    try {
      const folderList = await listDriveFolders('root');
      setFolders(folderList);
    } catch (err) {
      console.error("Error fetching drive folders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchFolders();
      // Set default new folder name
      const today = new Date().toISOString().split('T')[0];
      setNewFolderName(`iPhone Import ${today}`);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setCreating(true);
    try {
      const created = await createDriveFolder(newFolderName.trim());
      setFolders((prev) => [created, ...prev]);
      setSelectedFolder(created);
      setNewFolderName('');
    } catch (err) {
      alert("Không thể tạo thư mục. Vui lòng thử lại.");
    } finally {
      setCreating(false);
    }
  };

  const handleConfirm = () => {
    setStoredFolder(selectedFolder);
    onSelectFolder(selectedFolder);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HardDrive size={22} style={{ color: 'var(--primary)' }} />
            Chọn Thư Mục Google Drive
          </div>
          <button className="btn btn-outline" style={{ padding: '4px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Create new folder input */}
        <div className="form-group" style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '12px', borderRadius: '10px' }}>
          <label className="form-label" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FolderPlus size={14} style={{ color: 'var(--accent-emerald)' }} /> Tạo Thư Mục Mới Trên Drive:
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="form-input"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nhập tên thư mục mới..."
            />
            <button className="btn btn-success" onClick={handleCreateFolder} disabled={creating}>
              {creating ? 'Đang tạo...' : 'Tạo Thư Mục'}
            </button>
          </div>
        </div>

        {/* Existing Folder List */}
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <label className="form-label">Thư mục khả dụng:</label>
            <button className="btn btn-outline" style={{ padding: '2px 8px', fontSize: '0.75rem' }} onClick={fetchFolders}>
              <RefreshCw size={12} className={loading ? 'spin' : ''} /> Tải lại
            </button>
          </div>

          <div style={{ maxH: '200px', maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '6px' }}>
            <div
              className={`photo-item-mini ${selectedFolder.id === 'root' ? 'active' : ''}`}
              onClick={() => setSelectedFolder({ id: 'root', name: 'My Drive (Thư mục gốc)' })}
              style={{ cursor: 'pointer', marginBottom: '4px' }}
            >
              <Folder size={18} style={{ color: 'var(--accent-amber)' }} />
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>My Drive (Thư mục gốc)</span>
              {selectedFolder.id === 'root' && <Check size={16} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
            </div>

            {folders.map((f) => (
              <div
                key={f.id}
                className={`photo-item-mini ${selectedFolder.id === f.id ? 'active' : ''}`}
                onClick={() => setSelectedFolder(f)}
                style={{ cursor: 'pointer', marginBottom: '4px' }}
              >
                <Folder size={18} style={{ color: 'var(--primary)' }} />
                <span style={{ fontSize: '0.88rem' }}>{f.name}</span>
                {selectedFolder.id === f.id && <Check size={16} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
              </div>
            ))}
          </div>
        </div>

        {/* Selected target info */}
        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Đã chọn: <b style={{ color: 'var(--text-main)' }}>{selectedFolder.name}</b>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Hủy Bỏ</button>
          <button className="btn btn-primary" onClick={handleConfirm}>
            Xác Nhận Thư Mục Này
          </button>
        </div>
      </div>
    </div>
  );
}
