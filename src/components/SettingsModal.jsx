import React, { useState } from 'react';
import { Settings, X, Key, Info } from 'lucide-react';
import { getClientId, setClientId } from '../services/googleDriveService';

export default function SettingsModal({ isOpen, onClose }) {
  const [clientIdInput, setClientIdInput] = useState(getClientId());

  if (!isOpen) return null;

  const handleSave = () => {
    setClientId(clientIdInput.trim());
    alert("Đã lưu cấu hình Google Client ID thành công!");
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={22} style={{ color: 'var(--primary)' }} />
            Cấu Hình Google OAuth Client ID
          </div>
          <button className="btn btn-outline" style={{ padding: '4px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="form-group">
          <label className="form-label">
            <Key size={14} /> Google Client ID (OAuth 2.0 Client):
          </label>
          <input
            type="text"
            className="form-input"
            value={clientIdInput}
            onChange={(e) => setClientIdInput(e.target.value)}
            placeholder="xxxxxx.apps.googleusercontent.com"
          />
        </div>

        <div className="info-card" style={{ marginBottom: '16px' }}>
          <div className="info-card-header">
            <Info size={16} /> Chế độ Demo & Cách lấy OAuth Key:
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: '1.5' }}>
            • <b>Chế độ Demo (Mô phỏng):</b> Cho phép test giao diện, bản đồ mà không cần nhập key, nhưng hình ảnh <b>không được tải thật lên Google Drive</b>.<br/>
            • <b>Để tải thật lên Google Drive:</b> Bạn cần tạo một dự án trên <b>Google Cloud Console</b>, kích hoạt <b>Google Drive API</b>, tạo OAuth Client ID (Web Application) và điền Client ID đó vào ô bên trên.<br/>
            • ⚠️ <b>Lưu ý:</b> Sau khi Lưu cấu hình Client ID mới, hãy bấm <b>Đăng xuất</b> tài khoản hiện tại và <b>Đăng nhập lại</b> để áp dụng xác thực thật.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Đóng</button>
          <button className="btn btn-primary" onClick={handleSave}>
            Lưu Cấu Hình
          </button>
        </div>
      </div>
    </div>
  );
}
