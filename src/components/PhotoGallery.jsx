import React from 'react';
import { MapPin, Calendar, HardDrive, CheckSquare, Square, Eye } from 'lucide-react';

export default function PhotoGallery({
  photos,
  selectedPhotoId,
  onSelectPhoto,
  onOpenDetail
}) {
  if (photos.length === 0) {
    return (
      <div className="empty-state" style={{ flex: 1 }}>
        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📱</div>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', color: 'var(--text-main)' }}>Chưa có hình ảnh nào</h3>
        <p style={{ maxWidth: '360px', fontSize: '0.88rem' }}>
          Nhấp nút "Chọn Thư Mục DCIM (iPhone)" ở thanh bên để nhập ảnh và xem vị trí trên bản đồ.
        </p>
      </div>
    );
  }

  return (
    <div className="gallery-grid">
      {photos.map((photo) => (
        <div
          key={photo.id}
          className="gallery-card"
          style={{
            borderColor: selectedPhotoId === photo.id ? 'var(--primary)' : 'var(--glass-border)',
            boxShadow: selectedPhotoId === photo.id ? '0 0 15px var(--primary-glow)' : 'none'
          }}
        >
          <div className="gallery-img-wrapper" onClick={() => {
            onSelectPhoto(photo);
            if (onOpenDetail) onOpenDetail(photo);
          }}>
            {photo.isVideo && photo.previewUrl.startsWith('blob:') ? (
              <video
                src={photo.previewUrl}
                className="gallery-img"
                muted
                loop
                playsInline
                onMouseEnter={(e) => e.target.play()}
                onMouseLeave={(e) => e.target.pause()}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex' }}>
                <img
                  src={photo.previewUrl || photo.fallbackSvg}
                  alt={photo.name}
                  className="gallery-img"
                  onError={(e) => {
                    e.target.onerror = null;
                    if (photo.fallbackSvg) e.target.src = photo.fallbackSvg;
                  }}
                />
                {photo.isVideo && (
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ background: 'rgba(15,23,42,0.8)', width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', border: '1px solid rgba(255,255,255,0.2)' }}>▶</div>
                  </div>
                )}
              </div>
            )}
            <div
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                zIndex: 2,
                display: 'flex',
                gap: '4px'
              }}
            >
              {photo.isVideo && (
                <span className="badge badge-nogps" style={{ background: 'rgba(59,130,246,0.3)', color: '#93c5fd', borderColor: 'rgba(59,130,246,0.4)' }}>
                  VIDEO
                </span>
              )}
              {photo.hasGps ? (
                <span className="badge badge-gps">
                  <MapPin size={10} /> GPS
                </span>
              ) : (
                <span className="badge badge-nogps">No GPS</span>
              )}
            </div>
          </div>

          <div className="gallery-card-body">
            <div className="gallery-card-title">{photo.name}</div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              <div>📏 {photo.sizeFormatted} • {photo.model}</div>
              <div>📅 {photo.dateTimeOriginal || photo.lastModified}</div>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <button
                className="btn btn-outline"
                style={{ flex: 1, padding: '4px', fontSize: '0.75rem', justifyContent: 'center' }}
                onClick={() => onOpenDetail(photo)}
              >
                <Eye size={12} /> Xem chi tiết
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
