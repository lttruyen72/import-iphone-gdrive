import React, { useState } from 'react';
import { X, Send, Link, ShieldAlert, CheckCircle2, UserPlus, Globe } from 'lucide-react';
import { shareFolderWithPermission } from '../services/googleDriveService';

export default function ShareModal({ isOpen, onClose, folder, photos, showToast }) {
  const [emailInput, setEmailInput] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(null);
  const [linkCopied, setLinkCopied] = useState(false);

  if (!isOpen || !folder) return null;

  const handleShareEmails = async (e) => {
    e.preventDefault();
    if (!emailInput.trim()) return;

    setIsSharing(true);
    setShareSuccess(null);

    const emails = emailInput
      .split(',')
      .map((em) => em.trim())
      .filter((em) => em.length > 0);

    try {
      for (const email of emails) {
        await shareFolderWithPermission(folder.id, 'user', 'reader', email);
      }
      setShareSuccess(`Đã chia sẻ quyền truy cập thư mục cho: ${emails.join(', ')}`);
      setEmailInput('');
      if (showToast) showToast('👥 Đã phân quyền Google Drive thành công!');
    } catch (err) {
      console.error(err);
      setShareSuccess(`❌ Lỗi: ${err.message}`);
    } finally {
      setIsSharing(false);
    }
  };

  const handleMakePublic = async () => {
    setIsSharing(true);
    setShareSuccess(null);
    try {
      await shareFolderWithPermission(folder.id, 'anyone', 'reader');
      setShareSuccess('🔓 Đã bật chế độ công khai thư mục! Bất kỳ ai đăng nhập Google cũng có thể xem thư mục này.');
      if (showToast) showToast('🔓 Thư mục đã được đặt ở chế độ Công khai!');
    } catch (err) {
      console.error(err);
      setShareSuccess(`❌ Lỗi: ${err.message}`);
    } finally {
      setIsSharing(false);
    }
  };

  // Option 1: URL Login-based Link
  const getLoginShareUrl = () => {
    return `${window.location.origin}${window.location.pathname}?folderId=${folder.id}&folderName=${encodeURIComponent(folder.name)}`;
  };

  const handleCopyLoginLink = () => {
    navigator.clipboard.writeText(getLoginShareUrl());
    setLinkCopied(true);
    if (showToast) showToast('📋 Đã sao chép liên kết yêu cầu đăng nhập!');
    setTimeout(() => setLinkCopied(false), 2000);
  };

  // Option 2: URL No-login Packaged Link (Max 40 photos)
  const getNoLoginShareUrl = () => {
    // Limit to first 40 photos to prevent URL length limits in browsers
    const listToPack = photos.slice(0, 40);
    const minimal = listToPack.map(p => {
      const isDrivePhoto = p.id && !p.id.toString().startsWith('photo_');
      const publicUrl = isDrivePhoto
        ? `https://drive.google.com/thumbnail?sz=w800&id=${p.id}`
        : p.previewUrl;

      return {
        i: p.id,
        n: p.name,
        la: p.latitude,
        lo: p.longitude,
        d: p.dateTimeOriginal,
        mk: p.make,
        md: p.model,
        pr: publicUrl,
        v: p.isVideo ? 1 : 0
      };
    });
    
    const json = JSON.stringify(minimal);
    // Safe Unicode Base64 encoding
    const base64 = btoa(encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (match, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    }));

    return `${window.location.origin}${window.location.pathname}?shareData=${base64}`;
  };

  const handleCopyNoLoginLink = () => {
    const hasLocalPhotos = photos.some(p => p.id && p.id.toString().startsWith('photo_'));
    if (hasLocalPhotos) {
      alert("⚠️ Phát hiện ảnh chưa được tải lên Google Drive!\n\nBạn cần nhấn nút 'Đưa Lên Google Drive' ở bảng điều khiển trước khi tạo liên kết chia sẻ, vì ảnh lưu tạm trên máy của bạn (blob:) người khác sẽ không xem được.");
      return;
    }

    try {
      const url = getNoLoginShareUrl();
      navigator.clipboard.writeText(url);
      if (showToast) showToast('🚀 Đã sao chép liên kết xem nhanh không cần đăng nhập!');
      alert(`Đã tạo liên kết xem nhanh thành công!\n\nĐể người nhận xem được ảnh, bạn cần chắc chắn đã nhấp nút "Mở công khai thư mục cho bất kỳ ai" bên dưới để cấp quyền đọc ảnh trên Drive.`);
    } catch (e) {
      console.error(e);
      alert('Không thể tạo liên kết. Số lượng ảnh quá lớn hoặc dữ liệu không hợp lệ.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{
          maxWidth: '560px',
          width: '95%',
          background: 'rgba(15, 23, 42, 0.98)',
          border: '1px solid var(--glass-border)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          padding: '24px',
          animation: 'fadeIn 0.2s ease'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header" style={{ marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
          <div className="modal-title">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>🔗 Chia Sẻ Bộ Sưu Tập</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Thư mục: {folder.name}</span>
          </div>
          <button className="btn btn-outline" style={{ padding: '6px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Method 1: No login Quick view */}
          <div style={{
            background: 'rgba(59, 130, 246, 0.08)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '12px',
            padding: '16px'
          }}>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              ⚡ Cách 1: Xem nhanh không cần đăng nhập (Khuyên dùng)
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.4 }}>
              Hệ thống sẽ nén dữ liệu vị trí và ảnh hiện tại trực tiếp vào liên kết. Người nhận mở link là xem được ngay bản đồ và ảnh mà không cần đăng nhập Google.
            </p>
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
              onClick={handleCopyNoLoginLink}
            >
              <Link size={16} /> Tạo & sao chép liên kết xem nhanh
            </button>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textAlign: 'center', marginTop: '6px' }}>
              * Hỗ trợ tối đa 40 ảnh để đảm bảo đường link hoạt động tốt nhất.
            </div>
          </div>

          {/* Method 2: Google Drive Access configuration */}
          <div style={{
            background: 'rgba(30, 41, 59, 0.6)',
            border: '1px solid var(--glass-border)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              👤 Cách 2: Phân quyền trực tiếp trên Google Drive
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              Cấp quyền xem thư mục cho người nhận. Người nhận cần đăng nhập tài khoản Google của họ để xem.
            </p>

            {/* Email form */}
            <form onSubmit={handleShareEmails} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Nhập email gmail (ví dụ: user1@gmail.com, user2@gmail.com)"
                style={{ flex: 1, fontSize: '0.8rem', padding: '8px 12px' }}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                disabled={isSharing}
              />
              <button
                type="submit"
                className="btn btn-success"
                style={{ padding: '8px 14px', fontSize: '0.8rem' }}
                disabled={isSharing || !emailInput.trim()}
              >
                <UserPlus size={14} /> {isSharing ? '...' : 'Cấp quyền'}
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ height: '1px', flex: 1, background: 'rgba(255,255,255,0.06)' }}></div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>HOẶC</span>
              <div style={{ height: '1px', flex: 1, background: 'rgba(255,255,255,0.06)' }}></div>
            </div>

            {/* Make public on Drive */}
            <button
              className="btn btn-outline"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '8px' }}
              onClick={handleMakePublic}
              disabled={isSharing}
            >
              <Globe size={14} /> Mở công khai thư mục cho bất kỳ ai đăng nhập Google
            </button>

            {/* Copy standard link */}
            <div style={{ marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Liên kết thư mục Google Drive:</span>
                <button
                  onClick={handleCopyLoginLink}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }}
                >
                  {linkCopied ? 'Đã sao chép!' : 'Sao chép link'}
                </button>
              </div>
              <div style={{
                background: 'rgba(15, 23, 42, 0.4)',
                border: '1px solid var(--glass-border)',
                borderRadius: '6px',
                padding: '8px',
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {getLoginShareUrl()}
              </div>
            </div>
          </div>

          {/* Feedback message */}
          {shareSuccess && (
            <div style={{
              background: shareSuccess.startsWith('❌') ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.1)',
              border: `1px solid ${shareSuccess.startsWith('❌') ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)'}`,
              borderRadius: '8px',
              padding: '12px',
              fontSize: '0.8rem',
              color: shareSuccess.startsWith('❌') ? 'var(--accent-rose)' : 'var(--accent-emerald)',
              lineHeight: 1.4
            }}>
              {shareSuccess}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
