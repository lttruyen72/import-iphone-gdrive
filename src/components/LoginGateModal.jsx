import React from 'react';
import { LogIn, ShieldCheck, FolderPlus, MapPin, Smartphone, AlertCircle } from 'lucide-react';

export default function LoginGateModal({ isOpen, onClose, onLogin }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '520px', textAlign: 'center', padding: '32px 28px' }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(16, 185, 129, 0.2))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 18px auto',
          border: '1px solid rgba(255, 255, 255, 0.15)'
        }}>
          <LogIn size={32} style={{ color: 'var(--primary)' }} />
        </div>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px', color: '#fff' }}>
          Đăng Nhập Tài Khoản Gmail
        </h2>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.5 }}>
          Để tự động up hình ảnh trích xuất vị trí GPS từ iPhone lên <b>Google Drive</b> theo thư mục chỉ định, ứng dụng yêu cầu bạn kết nối tài khoản Gmail.
        </p>

        {/* Benefits list */}
        <div style={{
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid var(--glass-border)',
          borderRadius: '12px',
          padding: '16px',
          textAlign: 'left',
          marginBottom: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          fontSize: '0.84rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
            <span>Đăng nhập an toàn trực tiếp qua Google OAuth2 / Gmail</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FolderPlus size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>Tự động tải ảnh lên thư mục Drive đã chọn trên trang web</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <MapPin size={18} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
            <span>Giữ nguyên 100% tọa độ GPS & thời gian chụp EXIF</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            className="btn btn-primary"
            onClick={onLogin}
            style={{
              padding: '12px 20px',
              fontSize: '1rem',
              fontWeight: 700,
              justifyContent: 'center',
              boxShadow: '0 4px 20px rgba(59, 130, 246, 0.4)'
            }}
          >
            <LogIn size={20} /> Đăng Nhập Ngay Bằng Account Gmail
          </button>

          <button
            className="btn btn-outline"
            onClick={onClose}
            style={{ padding: '8px 16px', fontSize: '0.82rem', justifyContent: 'center', opacity: 0.8 }}
          >
            Bỏ qua & Xem chế độ trải nghiệm
          </button>
        </div>
      </div>
    </div>
  );
}
