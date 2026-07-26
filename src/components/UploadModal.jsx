import React, { useState, useEffect } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, X, ExternalLink } from 'lucide-react';
import { uploadFileToDrive } from '../services/googleDriveService';

export default function UploadModal({
  isOpen,
  onClose,
  photos,
  targetFolder
}) {
  const [uploadStatus, setUploadStatus] = useState({});
  const [overallProgress, setOverallProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  const startBatchUpload = async () => {
    if (!photos || photos.length === 0) return;
    setIsUploading(true);
    setCompletedCount(0);
    setOverallProgress(0);

    const initialStatus = {};
    photos.forEach((p) => {
      initialStatus[p.id] = { progress: 0, status: 'pending', driveLink: null };
    });
    setUploadStatus(initialStatus);

    let completed = 0;
    const folderId = targetFolder ? targetFolder.id : 'root';

    for (const photo of photos) {
      setUploadStatus((prev) => ({
        ...prev,
        [photo.id]: { ...prev[photo.id], status: 'uploading' }
      }));

      try {
        const result = await uploadFileToDrive(photo, folderId, (percent) => {
          setUploadStatus((prev) => ({
            ...prev,
            [photo.id]: { ...prev[photo.id], progress: percent }
          }));
        });

        completed += 1;
        setCompletedCount(completed);
        setOverallProgress(Math.round((completed / photos.length) * 100));

        setUploadStatus((prev) => ({
          ...prev,
          [photo.id]: {
            progress: 100,
            status: 'success',
            driveLink: result.webViewLink || 'https://drive.google.com'
          }
        }));
      } catch (err) {
        console.error(`Failed uploading ${photo.name}:`, err);
        setUploadStatus((prev) => ({
          ...prev,
          [photo.id]: { progress: 0, status: 'error', error: err.message }
        }));
      }
    }

    setIsUploading(false);
  };

  useEffect(() => {
    if (isOpen) {
      startBatchUpload();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '600px' }}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UploadCloud size={24} style={{ color: 'var(--primary)' }} />
            {isUploading ? 'Đang Tải Ảnh Lên Google Drive...' : 'Hoàn Tất Đăng Tải Ảnh'}
          </div>
          {!isUploading && (
            <button className="btn btn-outline" style={{ padding: '4px' }} onClick={onClose}>
              <X size={18} />
            </button>
          )}
        </div>

        {/* Destination target folder */}
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
          Lưu vào thư mục: <b style={{ color: 'var(--accent-emerald)' }}>{targetFolder ? targetFolder.name : 'My Drive'}</b>
        </div>

        {/* Overall progress bar */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Tiến trình tổng quan:</span>
            <span>{completedCount} / {photos.length} ảnh ({overallProgress}%)</span>
          </div>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: `${overallProgress}%` }} />
          </div>
        </div>

        {/* File items upload list */}
        <div style={{ maxHeight: '240px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '8px' }}>
          {photos.map((photo) => {
            const item = uploadStatus[photo.id] || { progress: 0, status: 'pending' };
            return (
              <div key={photo.id} className="photo-item-mini" style={{ marginBottom: '6px' }}>
                <img src={photo.previewUrl} alt={photo.name} className="photo-thumb-mini" />
                <div className="photo-info-mini">
                  <div className="photo-name-mini">{photo.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {item.status === 'uploading' && `Đang tải lên... ${item.progress}%`}
                    {item.status === 'success' && 'Đã tải lên thành công'}
                    {item.status === 'error' && 'Thất bại'}
                    {item.status === 'pending' && 'Đang chờ...'}
                  </div>
                </div>

                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {item.status === 'success' && (
                    <CheckCircle2 size={20} style={{ color: 'var(--accent-emerald)' }} />
                  )}
                  {item.status === 'error' && (
                    <AlertCircle size={20} style={{ color: 'var(--accent-rose)' }} />
                  )}
                  {item.status === 'uploading' && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}>
                      {item.progress}%
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          {!isUploading ? (
            <button className="btn btn-primary" onClick={onClose}>
              Đóng & Hoàn Tất
            </button>
          ) : (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Vui lòng không đóng cửa sổ trong lúc tải ảnh...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
