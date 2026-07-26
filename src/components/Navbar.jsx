import React from 'react';
import { Smartphone, MapPin, UploadCloud, Settings, LogIn, LogOut, Image as ImageIcon } from 'lucide-react';
import { isDemoMode } from '../services/googleDriveService';

export default function Navbar({
  activeTab,
  setActiveTab,
  photosCount,
  geotaggedCount,
  isLoggedIn,
  userProfile,
  onLogin,
  onLogout,
  onOpenSettings,
  onStartUpload,
  onOpenFolderModal,
  selectedDriveFolder
}) {
  const showDemoBadge = isLoggedIn && isDemoMode();

  return (
    <nav className="navbar">
      <div className="brand">
        <div className="brand-icon">
          <Smartphone size={22} />
        </div>
        <div>
          <div className="brand-title">iPhone Photo Geotag & Drive Importer</div>
          <div className="brand-subtitle">Trích xuất vị trí GPS • Đồng bộ Google Drive</div>
        </div>
      </div>

      <div className="view-tabs">
        <button
          className={`tab-btn ${activeTab === 'split' ? 'active' : ''}`}
          onClick={() => setActiveTab('split')}
        >
          <MapPin size={16} /> Split View (Bản đồ + Bộ sưu tập)
        </button>
        <button
          className={`tab-btn ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
        >
          <MapPin size={16} /> Bản Đồ Vị Trí ({geotaggedCount})
        </button>
        <button
          className={`tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => setActiveTab('gallery')}
        >
          <ImageIcon size={16} /> Bộ Sưu Tập ({photosCount})
        </button>
      </div>

      <div className="nav-controls">
        {isLoggedIn && selectedDriveFolder && (
          <button
            className="btn btn-outline"
            style={{ fontSize: '0.78rem', padding: '6px 12px', borderColor: 'rgba(16, 185, 129, 0.4)', color: 'var(--accent-emerald)' }}
            onClick={onOpenFolderModal}
            title="Đổi thư mục lưu trữ trên Google Drive"
          >
            📁 Drive: <b>{selectedDriveFolder.name}</b>
          </button>
        )}

        {photosCount > 0 && (
          <button className="btn btn-success" onClick={onStartUpload}>
            <UploadCloud size={18} />
            Đưa Lên Google Drive
          </button>
        )}

        <button className="btn btn-outline" onClick={onOpenSettings} title="Cấu hình OAuth Client ID">
          <Settings size={18} />
        </button>

        {isLoggedIn ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {showDemoBadge && (
              <span 
                style={{ fontSize: '0.74rem', color: 'var(--accent-amber)', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600 }}
                title="Ứng dụng đang chạy giả lập chưa đưa lên Drive thật. Hãy cấu hình Client ID thật để kết nối."
              >
                ⚠️ Chế độ Demo
              </span>
            )}
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              ✉️ {userProfile ? userProfile.email : 'Gmail (Đã kết nối)'}
            </span>
            <button className="btn btn-secondary" style={{ padding: '6px 10px' }} onClick={onLogout} title="Đăng xuất khỏi Gmail">
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={onLogin}>
            <LogIn size={16} /> Đăng nhập Gmail
          </button>
        )}
      </div>
    </nav>
  );
}
