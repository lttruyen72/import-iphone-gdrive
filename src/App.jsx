import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import PhotoImporter from './components/PhotoImporter';
import PhotoMap from './components/PhotoMap';
import PhotoGallery from './components/PhotoGallery';
import DriveFolderModal from './components/DriveFolderModal';
import UploadModal from './components/UploadModal';
import PhotoDetailModal from './components/PhotoDetailModal';
import SettingsModal from './components/SettingsModal';
import LoginGateModal from './components/LoginGateModal';
import ShareModal from './components/ShareModal';

import { parseImageMetadata } from './services/exifService';
import { getAccessToken, loginGoogle, logoutGoogle, getUserProfile, getStoredFolder, setStoredFolder, fetchFolderPhotos, fetchCommentsFile, saveCommentsFile } from './services/googleDriveService';
import './styles/main.css';

export default function App() {
  const [photos, setPhotos] = useState(() => {
    try {
      const cached = localStorage.getItem('cached_photos');
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [detailPhoto, setDetailPhoto] = useState(null);
  const [activeTab, setActiveTab] = useState('split'); // 'split', 'map', 'gallery'
  
  // Modals
  const [isDriveFolderOpen, setIsDriveFolderOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoginGateOpen, setIsLoginGateOpen] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(!!getAccessToken());
  const [userProfile, setUserProfile] = useState(getUserProfile());
  const [targetDriveFolder, setTargetDriveFolder] = useState(getStoredFolder());
  const [isSyncing, setIsSyncing] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);
  const [commentsData, setCommentsData] = useState(() => {
    try {
      const cached = localStorage.getItem('comments_data');
      return cached ? JSON.parse(cached) : {};
    } catch (e) {
      return {};
    }
  });
  const [commentsFileId, setCommentsFileId] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) {
        setIsSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSyncFromDrive = async (folderId = targetDriveFolder?.id) => {
    if (!folderId || folderId === 'root') return;
    setIsSyncing(true);
    try {
      const drivePhotos = await fetchFolderPhotos(folderId);
      setPhotos(drivePhotos);
      
      // Cache photos for offline/reload persistence
      try {
        localStorage.setItem('cached_photos', JSON.stringify(drivePhotos));
      } catch (e) {}

      if (drivePhotos.length > 0) {
        const firstGps = drivePhotos.find(p => p.hasGps);
        if (firstGps) setSelectedPhoto(firstGps);
      }

      // Load comments for the drive folder
      try {
        const commentsRes = await fetchCommentsFile(folderId);
        if (commentsRes) {
          setCommentsData(commentsRes.data || {});
          setCommentsFileId(commentsRes.fileId);
          localStorage.setItem('comments_data', JSON.stringify(commentsRes.data || {}));
        }
      } catch (err) {
        console.warn("Failed to load comments from Drive:", err);
      }
    } catch (err) {
      console.error("Error syncing from Drive:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle shared collection links (?folderId=...&folderName=... OR ?shareData=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedFolderId = params.get('folderId');
    const sharedFolderName = params.get('folderName');
    const shareData = params.get('shareData');

    if (shareData) {
      try {
        const decoded = decodeURIComponent(atob(shareData).split('').map((c) => {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const minimal = JSON.parse(decoded);
        const unpackedPhotos = minimal.map(p => ({
          id: p.i,
          name: p.n,
          hasGps: p.la !== null && p.lo !== null,
          latitude: p.la,
          longitude: p.lo,
          dateTimeOriginal: p.d,
          make: p.mk,
          model: p.md,
          previewUrl: p.pr,
          isVideo: p.v === 1,
          sizeFormatted: 'Chia sẻ không đăng nhập'
        }));

        setPhotos(unpackedPhotos);
        if (unpackedPhotos.length > 0) {
          const firstGps = unpackedPhotos.find(p => p.hasGps);
          if (firstGps) setSelectedPhoto(firstGps);
        }

        // Disable folder target to indicate it's a shared quick view
        setTargetDriveFolder({ id: 'shared_view', name: '👁️ Bộ sưu tập xem nhanh (Không đăng nhập)' });
        showToast(`⚡ Đã tải ${unpackedPhotos.length} ảnh chia sẻ không cần đăng nhập!`);

        // Clean query parameters from address bar
        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
        window.history.pushState({ path: newUrl }, '', newUrl);
        return;
      } catch (e) {
        console.error("Failed to unpack shareData:", e);
      }
    }

    if (sharedFolderId && sharedFolderName) {
      const decodedName = decodeURIComponent(sharedFolderName);
      const sharedFolder = { id: sharedFolderId, name: decodedName };
      
      setTargetDriveFolder(sharedFolder);
      setStoredFolder(sharedFolder);
      showToast(`📁 Kết nối bộ sưu tập chia sẻ: "${decodedName}"`);

      // Clean query parameters from address bar for clean view
      const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.pushState({ path: newUrl }, '', newUrl);

      if (isLoggedIn) {
        handleSyncFromDrive(sharedFolderId);
      } else {
        setIsLoginGateOpen(true);
      }
    }
  }, [isLoggedIn]);

  useEffect(() => {
    const hasToken = !!getAccessToken();
    setIsLoggedIn(hasToken);
    if (hasToken) {
      setUserProfile(getUserProfile());
      const savedFolder = getStoredFolder();
      if (savedFolder && savedFolder.id !== 'root') {
        handleSyncFromDrive(savedFolder.id);
      }
    } else {
      // Mandate/Prompt Login Gate when connecting to app
      setIsLoginGateOpen(true);
    }
  }, [isLoggedIn]);

  const handleAddFiles = async (files) => {
    const validImageFiles = files.filter(f => f.type.startsWith('image/') || f.type.startsWith('video/') || /\.(heic|heif|jpg|jpeg|png|mp4|mov|m4v|quicktime)$/i.test(f.name));
    
    if (validImageFiles.length === 0) return;

    // Parse EXIF metadata for all files in parallel
    const parsedPhotos = await Promise.all(
      validImageFiles.map(file => parseImageMetadata(file))
    );

    setPhotos((prev) => [...prev, ...parsedPhotos]);
    if (parsedPhotos.length > 0) {
      const firstGps = parsedPhotos.find(p => p.hasGps);
      if (firstGps) setSelectedPhoto(firstGps);
    }
  };

  const handleClearPhotos = () => {
    photos.forEach(p => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
    setSelectedPhoto(null);
  };

  const handleLoginGoogle = () => {
    loginGoogle(
      (token, profile) => {
        setIsLoggedIn(true);
        setUserProfile(profile || getUserProfile());
        setIsLoginGateOpen(false);
        // Automatically prompt for Drive folder selection right after login
        setIsDriveFolderOpen(true);
      },
      (err) => console.error("Google login error:", err)
    );
  };

  const handleLogoutGoogle = () => {
    logoutGoogle();
    setIsLoggedIn(false);
    setUserProfile(null);
  };

  const handleStartUpload = () => {
    if (!isLoggedIn) {
      setIsLoginGateOpen(true);
      return;
    }
    if (!targetDriveFolder) {
      setIsDriveFolderOpen(true);
    } else {
      setIsUploadOpen(true);
    }
  };

  const handleSelectFolder = (folder) => {
    setTargetDriveFolder(folder);
    setStoredFolder(folder);
  };

  const handleAddComment = async (photoId, author, text, rating) => {
    const newComment = {
      author: author || 'Khách',
      text: text,
      rating: rating,
      date: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
    };
    
    const updatedComments = {
      ...commentsData,
      [photoId]: [...(commentsData[photoId] || []), newComment]
    };
    
    setCommentsData(updatedComments);
    localStorage.setItem('comments_data', JSON.stringify(updatedComments));
    
    // Save to Google Drive folder if logged in and not shared view
    if (targetDriveFolder && targetDriveFolder.id !== 'root' && targetDriveFolder.id !== 'shared_view') {
      try {
        const newFileId = await saveCommentsFile(targetDriveFolder.id, updatedComments, commentsFileId);
        if (newFileId) setCommentsFileId(newFileId);
      } catch (err) {
        console.error("Failed to sync comment to Google Drive folder:", err);
      }
    }
    
    showToast('💬 Đã thêm bình luận & đánh giá!');
  };

  const geotaggedCount = photos.filter((p) => p.hasGps).length;

  return (
    <div className="app-container">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        photosCount={photos.length}
        geotaggedCount={geotaggedCount}
        isLoggedIn={isLoggedIn}
        userProfile={userProfile}
        onLogin={() => setIsLoginGateOpen(true)}
        onLogout={handleLogoutGoogle}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenFolderModal={() => setIsDriveFolderOpen(true)}
        onStartUpload={handleStartUpload}
        selectedDriveFolder={targetDriveFolder}
      />

      {/* Main Content Area */}
      <div className="main-content">
        {/* Left Sidebar Importer */}
        {(!isMobile || isSidebarOpen) && (
          <>
            {isMobile && <div className="sidebar-backdrop" onClick={() => setIsSidebarOpen(false)} />}
            <PhotoImporter
              photos={photos}
              onAddFiles={handleAddFiles}
              onClearPhotos={handleClearPhotos}
              onSelectPhoto={(photo) => {
                setSelectedPhoto(photo);
                if (!photo.hasGps && activeTab === 'map') setActiveTab('split');
                if (isMobile) setIsSidebarOpen(false); // Auto close sidebar drawer on selection
              }}
              selectedPhotoId={selectedPhoto ? selectedPhoto.id : null}
              selectedDriveFolder={targetDriveFolder}
              onOpenFolderModal={() => setIsDriveFolderOpen(true)}
              isLoggedIn={isLoggedIn}
              onSyncFromDrive={() => handleSyncFromDrive()}
              isSyncing={isSyncing}
              onOpenDetail={(photo) => setDetailPhoto(photo)}
              onOpenShareModal={() => setIsShareModalOpen(true)}
              className={isMobile ? 'open' : ''}
            />
          </>
        )}

        {/* View switching area */}
        {activeTab === 'split' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <PhotoMap
                photos={photos}
                selectedPhoto={selectedPhoto}
                onSelectPhoto={(photo) => setSelectedPhoto(photo)}
                onOpenDetail={(photo) => setDetailPhoto(photo)}
              />
            </div>
            {photos.length > 0 && (
              <div style={{ height: '220px', borderTop: '1px solid var(--glass-border)', overflow: 'hidden' }}>
                <PhotoGallery
                  photos={photos}
                  selectedPhotoId={selectedPhoto ? selectedPhoto.id : null}
                  onSelectPhoto={(photo) => setSelectedPhoto(photo)}
                  onOpenDetail={(photo) => setDetailPhoto(photo)}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'map' && (
          <PhotoMap
            photos={photos}
            selectedPhoto={selectedPhoto}
            onSelectPhoto={(photo) => setSelectedPhoto(photo)}
            onOpenDetail={(photo) => setDetailPhoto(photo)}
          />
        )}

        {activeTab === 'gallery' && (
          <PhotoGallery
            photos={photos}
            selectedPhotoId={selectedPhoto ? selectedPhoto.id : null}
            onSelectPhoto={(photo) => setSelectedPhoto(photo)}
            onOpenDetail={(photo) => setDetailPhoto(photo)}
          />
        )}
      </div>

      {/* Modals */}
      <LoginGateModal
        isOpen={isLoginGateOpen}
        onClose={() => setIsLoginGateOpen(false)}
        onLogin={handleLoginGoogle}
      />

      <DriveFolderModal
        isOpen={isDriveFolderOpen}
        onClose={() => setIsDriveFolderOpen(false)}
        onSelectFolder={handleSelectFolder}
      />

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => {
          setIsUploadOpen(false);
          if (targetDriveFolder) handleSyncFromDrive(targetDriveFolder.id);
        }}
        photos={photos}
        targetFolder={targetDriveFolder}
      />

      <PhotoDetailModal
        photo={detailPhoto}
        photos={photos}
        onSelectPhoto={(photo) => {
          setDetailPhoto(photo);
          setSelectedPhoto(photo);
        }}
        onClose={() => setDetailPhoto(null)}
        comments={commentsData[detailPhoto?.id] || []}
        onAddComment={handleAddComment}
        currentUser={userProfile}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        folder={targetDriveFolder}
        photos={photos}
        showToast={showToast}
      />

      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          background: 'rgba(16, 185, 129, 0.95)',
          color: 'white',
          padding: '14px 28px',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
          zIndex: 9999,
          fontWeight: 'bold',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.15)',
          fontSize: '0.88rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          transition: 'all 0.3s ease'
        }}>
          {toastMessage}
        </div>
      )}

      {/* Floating mobile toggle sidebar button */}
      {isMobile && (
        <button
          onClick={() => setIsSidebarOpen(prev => !prev)}
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '24px',
            zIndex: 1001,
            background: 'linear-gradient(135deg, var(--primary), var(--accent-purple))',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: '50px',
            height: '50px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)',
            cursor: 'pointer',
            fontSize: '1.2rem'
          }}
          title="Bảng điều khiển"
        >
          {isSidebarOpen ? '✖️' : '📁'}
        </button>
      )}
    </div>
  );
}
