import React, { useState, useEffect } from 'react';
import { X, MapPin, Camera, Calendar, HardDrive, ExternalLink, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

export default function PhotoDetailModal({ photo, photos = [], onSelectPhoto, onClose, comments = [], onAddComment, currentUser }) {
  const [scale, setScale] = useState(1);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [authorName, setAuthorName] = useState('');
  const [commentText, setCommentText] = useState('');

  // Reset zoom scale and inputs when switching photos
  useEffect(() => {
    if (photo) {
      setScale(1);
      setVideoLoadError(false);
      setUserRating(5);
      setCommentText('');
      setAuthorName(currentUser ? (currentUser.name || currentUser.email || '') : '');
    }
  }, [photo, currentUser]);

  const currentIndex = photo ? photos.findIndex((p) => p.id === photo.id) : -1;
  const totalPhotos = photos.length;

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    if (!photo || totalPhotos <= 1) return;
    const nextIndex = (currentIndex + 1) % totalPhotos;
    onSelectPhoto(photos[nextIndex]);
  };

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    if (!photo || totalPhotos <= 1) return;
    const prevIndex = (currentIndex - 1 + totalPhotos) % totalPhotos;
    onSelectPhoto(photos[prevIndex]);
  };

  // Keyboard Navigation Support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!photo) return;
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, photos, photo]);

  const toggleZoom = () => {
    setScale((prev) => (prev === 1 ? 2.5 : 1));
  };

  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.5, 4));
  };

  const handleZoomOut = () => {
    setScale((prev) => Math.max(prev - 0.5, 1));
  };

  if (!photo) return null;

  const mapUrl = photo.hasGps
    ? `https://www.google.com/maps?q=${photo.latitude},${photo.longitude}`
    : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{
          maxWidth: '900px',
          width: '95%',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          background: 'rgba(15, 23, 42, 0.96)',
          border: '1px solid var(--glass-border)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header" style={{ marginBottom: 0 }}>
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>{photo.name}</span>
            {totalPhotos > 1 && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '4px' }}>
                {currentIndex + 1} / {totalPhotos}
              </span>
            )}
          </div>
          <button className="btn btn-outline" style={{ padding: '6px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '16px', height: '480px' }}>
          
          {/* Main Photo Slider & Viewer */}
          <div
            style={{
              position: 'relative',
              background: '#090d16',
              borderRadius: '12px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(255,255,255,0.05)'
            }}
          >
            {/* Left Control Arrow */}
            {totalPhotos > 1 && (
              <button
                onClick={handlePrev}
                style={{
                  position: 'absolute',
                  left: 12,
                  zIndex: 10,
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = 'var(--primary)'}
                onMouseLeave={(e) => e.target.style.background = 'rgba(15, 23, 42, 0.7)'}
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {/* Right Control Arrow */}
            {totalPhotos > 1 && (
              <button
                onClick={handleNext}
                style={{
                  position: 'absolute',
                  right: 12,
                  zIndex: 10,
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = 'var(--primary)'}
                onMouseLeave={(e) => e.target.style.background = 'rgba(15, 23, 42, 0.7)'}
              >
                <ChevronRight size={24} />
              </button>
            )}

            {/* Zoom / Scale Image Wrapper */}
            {photo.isVideo ? (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', padding: '16px' }}>
                {videoLoadError ? (
                  <div style={{
                    padding: '24px',
                    background: 'rgba(30, 41, 59, 0.9)',
                    border: '1px solid rgba(244, 63, 94, 0.3)',
                    borderRadius: '12px',
                    maxWidth: '440px',
                    textAlign: 'center',
                    color: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <div style={{ fontSize: '2rem' }}>⚠️</div>
                    <h4 style={{ fontWeight: 'bold', fontSize: '0.92rem', color: 'var(--accent-rose)' }}>Không thể giải mã video này</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      Trình duyệt của bạn (Chrome/Edge trên Windows) không hỗ trợ định dạng mã hóa video HEVC/H.265 gốc từ iPhone.
                    </p>
                    <div style={{
                      background: 'rgba(59, 130, 246, 0.1)',
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      color: '#cbd5e1',
                      textAlign: 'left'
                    }}>
                      💡 <b>Mẹo khắc phục:</b> Hãy đưa video này lên thư mục <b>Google Drive</b> của bạn, sau đó bấm nút <b>"Đồng bộ"</b> để xem trực tiếp qua trình đám mây mượt mà!
                    </div>
                  </div>
                ) : (
                  photo.previewUrl && photo.previewUrl.startsWith('blob:') ? (
                    <video
                      src={photo.previewUrl}
                      controls
                      autoPlay
                      onError={() => setVideoLoadError(true)}
                      style={{ maxWidth: '96%', maxHeight: '94%', objectFit: 'contain' }}
                    />
                  ) : (
                    <iframe
                      src={photo.driveLink ? photo.driveLink.replace('/view', '/preview') : ''}
                      width="100%"
                      height="100%"
                      style={{ border: 'none', background: '#000', borderRadius: '8px' }}
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                    />
                  )
                )}
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  overflow: scale > 1 ? 'auto' : 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: scale === 1 ? 'zoom-in' : 'zoom-out'
                }}
                onClick={toggleZoom}
              >
                <img
                  src={photo.previewUrl || photo.fallbackSvg}
                  alt={photo.name}
                  onError={(e) => {
                    e.target.onerror = null;
                    if (photo.fallbackSvg) e.target.src = photo.fallbackSvg;
                  }}
                  style={{
                    maxWidth: '96%',
                    maxHeight: '94%',
                    objectFit: 'contain',
                    transform: `scale(${scale})`,
                    transition: scale === 1 ? 'transform 0.25s ease' : 'none',
                    transformOrigin: 'center center'
                  }}
                />
              </div>
            )}

            {/* Floating Zoom Bar Control */}
            {!photo.isVideo && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 10,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '20px',
                  padding: '6px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <button
                  className="btn btn-outline"
                  style={{ padding: '4px', border: 'none', background: 'transparent', color: scale === 1 ? 'var(--text-dim)' : 'white' }}
                  disabled={scale === 1}
                  onClick={(e) => { e.stopPropagation(); handleZoomOut(); }}
                >
                  <ZoomOut size={16} />
                </button>
                <span style={{ fontSize: '0.78rem', minWidth: '32px', textAlign: 'center', fontWeight: 'bold' }}>
                  {scale.toFixed(1)}x
                </span>
                <button
                  className="btn btn-outline"
                  style={{ padding: '4px', border: 'none', background: 'transparent' }}
                  onClick={(e) => { e.stopPropagation(); handleZoomIn(); }}
                >
                  <ZoomIn size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Sidebar Metadata Info */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              fontSize: '0.84rem',
              overflowY: 'auto',
              paddingRight: '4px',
              borderLeft: '1px solid rgba(255,255,255,0.06)',
              paddingLeft: '16px'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px', color: '#fff' }}>
              Chi Tiết Hình Ảnh
            </div>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <HardDrive size={13} /> Dung lượng file:
              </div>
              <div style={{ fontWeight: 600 }}>{photo.sizeFormatted}</div>
            </div>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Camera size={13} /> Thiết bị chụp:
              </div>
              <div style={{ fontWeight: 600 }}>{photo.make} {photo.model}</div>
            </div>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={13} /> Thời gian chụp:
              </div>
              <div style={{ fontWeight: 600 }}>{photo.dateTimeOriginal || photo.lastModified}</div>
            </div>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={13} /> Tọa độ GPS:
              </div>
              {photo.hasGps ? (
                <div>
                  <div style={{ color: 'var(--accent-emerald)', fontWeight: 700, margin: '4px 0', fontSize: '0.9rem' }}>
                    {photo.latitude.toFixed(6)}, {photo.longitude.toFixed(6)}
                  </div>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ fontSize: '0.74rem', padding: '4px 8px', marginTop: '6px', display: 'inline-flex', gap: '4px', width: '100%', justifyContent: 'center' }}
                  >
                    <ExternalLink size={12} /> Xem bản đồ vệ tinh
                  </a>
                </div>
              ) : (
                <div style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>Không tìm thấy vị trí GPS</div>
              )}
            </div>

            {photo.driveLink && (
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
                <a
                  href={photo.driveLink}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '8px' }}
                >
                  <ExternalLink size={14} /> Mở file trên Google Drive
                </a>
              </div>
            )}

            {/* Ratings & Comments */}
            <div style={{ marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>💬 Đánh giá & Bình luận</span>
                {comments.length > 0 && (
                  <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 'bold' }}>
                    ★ {(comments.reduce((acc, c) => acc + c.rating, 0) / comments.length).toFixed(1)} ({comments.length})
                  </span>
                )}
              </div>

              {/* Form submit review */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!commentText.trim()) return;
                  const finalAuthor = currentUser 
                    ? (currentUser.name || currentUser.email)
                    : (authorName.trim() || 'Khách');
                  if (onAddComment) {
                    onAddComment(photo.id, finalAuthor, commentText.trim(), userRating);
                  }
                  setCommentText('');
                  setUserRating(5);
                }} 
                style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đánh giá:</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setUserRating(star)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 0,
                          fontSize: '1.1rem',
                          color: star <= userRating ? '#f59e0b' : '#4b5563',
                          transition: 'color 0.15s ease'
                        }}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {currentUser ? (
                  <div style={{ fontSize: '0.76rem', color: 'var(--accent-emerald)', padding: '4px 0', fontWeight: 600 }}>
                    👤 Bình luận làm: {currentUser.name || currentUser.email}
                  </div>
                ) : (
                  <input
                    type="text"
                    placeholder="Tên của bạn (Tùy chọn)"
                    className="form-input"
                    style={{ fontSize: '0.78rem', padding: '6px 8px', width: '100%', background: 'rgba(15,23,42,0.4)', border: '1px solid var(--glass-border)' }}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                  />
                )}

                <textarea
                  placeholder="Viết nhận xét của bạn..."
                  className="form-input"
                  style={{ fontSize: '0.78rem', padding: '6px 8px', width: '100%', minHeight: '50px', resize: 'vertical', background: 'rgba(15,23,42,0.4)', border: '1px solid var(--glass-border)' }}
                  rows={2}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ fontSize: '0.75rem', padding: '6px 12px', alignSelf: 'flex-end', display: 'flex', gap: '4px' }}
                >
                  Gửi đánh giá
                </button>
              </form>

              {/* Comments List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px', maxH: '200px', overflowY: 'auto', paddingRight: '2px' }}>
                {comments.length === 0 ? (
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', textAlign: 'center', padding: '12px 0' }}>
                    Chưa có đánh giá nào cho hình này.
                  </div>
                ) : (
                  [...comments].reverse().map((c, idx) => (
                    <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '6px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', fontSize: '0.76rem', color: 'var(--primary)' }}>{c.author}</span>
                        <div style={{ display: 'flex' }}>
                          {Array.from({ length: 5 }, (_, i) => (
                            <span key={i} style={{ color: i < c.rating ? '#f59e0b' : '#4b5563', fontSize: '0.7rem' }}>★</span>
                          ))}
                        </div>
                      </div>
                      <p style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.3 }}>{c.text}</p>
                      <span style={{ fontSize: '0.62rem', color: 'var(--text-dim)', alignSelf: 'flex-end' }}>{c.date}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
