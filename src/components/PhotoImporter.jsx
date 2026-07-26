import React, { useRef } from 'react';
import { UploadCloud, FolderPlus, ImagePlus, Trash2, MapPin, Smartphone, HelpCircle, CheckCircle2, AlertCircle } from 'lucide-react';

export default function PhotoImporter({
  photos,
  onAddFiles,
  onClearPhotos,
  onSelectPhoto,
  selectedPhotoId,
  selectedDriveFolder,
  onOpenFolderModal,
  isLoggedIn,
  onSyncFromDrive,
  isSyncing,
  onOpenDetail,
  onOpenShareModal,
  className
}) {
  const folderInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(Array.from(e.target.files));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(Array.from(e.dataTransfer.files));
    }
  };

  const geotaggedCount = photos.filter((p) => p.hasGps).length;

  return (
    <aside className={`sidebar ${className || ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-title">
          <span>Import Ảnh Từ iPhone</span>
          {photos.length > 0 && (
            <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.75rem' }} onClick={onClearPhotos}>
              <Trash2 size={14} /> Xóa tất cả
            </button>
          )}
        </div>
      </div>

      <div className="sidebar-body">
        {/* Drive Target Folder Banner */}
        <div style={{
          background: 'rgba(59, 130, 246, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.25)',
          borderRadius: '10px',
          padding: '10px 12px',
          fontSize: '0.82rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Thư mục Google Drive chỉ định:</div>
              <div style={{ fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                📁 {selectedDriveFolder ? selectedDriveFolder.name : 'My Drive (Thư mục gốc)'}
              </div>
            </div>
            <button
              className="btn btn-outline"
              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
              onClick={onOpenFolderModal}
            >
              Đổi Thư Mục
            </button>
          </div>
          {isLoggedIn && selectedDriveFolder && selectedDriveFolder.id !== 'root' && (
            <>
              <button
                className="btn btn-success"
                style={{ width: '100%', padding: '6px', fontSize: '0.78rem', justifyContent: 'center', display: 'flex', gap: '6px', opacity: isSyncing ? 0.7 : 1 }}
                onClick={onSyncFromDrive}
                disabled={isSyncing}
              >
                <span>{isSyncing ? '⏳' : '🔄'}</span> {isSyncing ? 'Đang đồng bộ ảnh...' : 'Đồng Bộ Ảnh từ Drive về Bản Đồ'}
              </button>
              <button
                className="btn btn-secondary"
                style={{ width: '100%', padding: '6px', fontSize: '0.78rem', justifyContent: 'center', display: 'flex', gap: '6px', marginTop: '4px' }}
                onClick={onOpenShareModal}
              >
                <span>🔗</span> Chia sẻ bộ sưu tập này
              </button>
            </>
          )}
        </div>
        {/* Hidden inputs */}
        <input
          type="file"
          ref={folderInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
          webkitdirectory=""
          directory=""
          multiple
        />
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
          accept="image/*,.heic,.heif,.jpg,.jpeg,.png"
          multiple
        />

        {/* Dropzone */}
        <div
          className="dropzone"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
        >
          <div className="dropzone-icon">
            <UploadCloud size={28} />
          </div>
          <div>
            <div className="dropzone-text">Kéo thả ảnh hoặc Thư mục vào đây</div>
            <div className="dropzone-hint">Hỗ trợ JPG, HEIC, PNG từ iPhone</div>
          </div>
        </div>

        {/* Import Action Buttons */}
        <div className="import-actions">
          <button
            className="btn btn-primary"
            onClick={() => folderInputRef.current.click()}
          >
            <FolderPlus size={16} /> Chọn Thư Mục DCIM (iPhone)
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => fileInputRef.current.click()}
          >
            <ImagePlus size={16} /> Chọn Tệp Ảnh
          </button>
        </div>

        {/* Instructions Card */}
        <div className="info-card">
          <div className="info-card-header">
            <Smartphone size={16} /> Hướng dẫn lấy ảnh từ iPhone:
          </div>
          <ol>
            <li>Cắm cáp USB nối iPhone với máy tính PC/Laptop.</li>
            <li>Mở khóa màn hình iPhone và bấm <b>"Tin tưởng" (Trust)</b>.</li>
            <li>Bấm nút <b>"Chọn Thư Mục DCIM"</b> ở trên ➔ Mở ổ đĩa <b>Apple iPhone ➔ Internal Storage ➔ DCIM</b>.</li>
          </ol>
        </div>

        {/* Stats summary */}
        {photos.length > 0 && (
          <div className="stats-bar">
            <div className="stat-item">
              <div className="stat-val">{photos.length}</div>
              <div className="stat-lbl">Tổng số ảnh</div>
            </div>
            <div className="stat-item">
              <div className="stat-val" style={{ color: 'var(--accent-emerald)' }}>{geotaggedCount}</div>
              <div className="stat-lbl">Có tọa độ GPS</div>
            </div>
            <div className="stat-item">
              <div className="stat-val" style={{ color: 'var(--accent-rose)' }}>{photos.length - geotaggedCount}</div>
              <div className="stat-lbl">Không GPS</div>
            </div>
          </div>
        )}

        {/* Photo List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {photos.map((photo) => (
            <div
              key={photo.id}
              className={`photo-item-mini ${selectedPhotoId === photo.id ? 'active' : ''}`}
              onClick={() => onSelectPhoto(photo)}
              style={{
                borderColor: selectedPhotoId === photo.id ? 'var(--primary)' : 'var(--glass-border)',
                cursor: 'pointer'
              }}
            >
              <div style={{ position: 'relative', width: '44px', height: '44px', borderRadius: '6px', overflow: 'hidden' }}>
                <img
                  src={photo.previewUrl || photo.fallbackSvg}
                  alt={photo.name}
                  className="photo-thumb-mini"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPhoto(photo);
                    if (onOpenDetail) onOpenDetail(photo);
                  }}
                  style={{ cursor: 'zoom-in', width: '100%', height: '100%', borderRadius: 0 }}
                  onError={(e) => {
                    e.target.onerror = null;
                    if (photo.fallbackSvg) e.target.src = photo.fallbackSvg;
                  }}
                />
                {photo.isVideo && (
                  <div style={{
                    position: 'absolute',
                    bottom: 2,
                    right: 2,
                    background: 'rgba(15, 23, 42, 0.85)',
                    color: 'white',
                    fontSize: '8px',
                    borderRadius: '3px',
                    padding: '1px 3px',
                    lineHeight: 1,
                    pointerEvents: 'none',
                    border: '1px solid rgba(255,255,255,0.15)'
                  }}>▶</div>
                )}
              </div>
              <div className="photo-info-mini">
                <div className="photo-name-mini">{photo.name}</div>
                <div className="photo-meta-mini">
                  <span>{photo.sizeFormatted}</span>
                  {photo.hasGps ? (
                    <span className="badge badge-gps">
                      <MapPin size={10} /> {photo.latitude.toFixed(4)}, {photo.longitude.toFixed(4)}
                    </span>
                  ) : (
                    <span className="badge badge-nogps">Không GPS</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
