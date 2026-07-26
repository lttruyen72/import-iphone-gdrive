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

import { parseImageMetadata } from './services/exifService';
import { getAccessToken, loginGoogle, logoutGoogle, getUserProfile, getStoredFolder, setStoredFolder, fetchFolderPhotos } from './services/googleDriveService';
import './styles/main.css';

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [detailPhoto, setDetailPhoto] = useState(null);
  const [activeTab, setActiveTab] = useState('split'); // 'split', 'map', 'gallery'
  
  // Modals
  const [isDriveFolderOpen, setIsDriveFolderOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoginGateOpen, setIsLoginGateOpen] = useState(false);

  // Google Drive state
  const [isLoggedIn, setIsLoggedIn] = useState(!!getAccessToken());
  const [userProfile, setUserProfile] = useState(getUserProfile());
  const [targetDriveFolder, setTargetDriveFolder] = useState(getStoredFolder());
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncFromDrive = async (folderId = targetDriveFolder?.id) => {
    if (!folderId || folderId === 'root') return;
    setIsSyncing(true);
    try {
      const drivePhotos = await fetchFolderPhotos(folderId);
      setPhotos(drivePhotos);
      if (drivePhotos.length > 0) {
        const firstGps = drivePhotos.find(p => p.hasGps);
        if (firstGps) setSelectedPhoto(firstGps);
      }
    } catch (err) {
      console.error("Error syncing from Drive:", err);
    } finally {
      setIsSyncing(false);
    }
  };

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
    const validImageFiles = files.filter(f => f.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png)$/i.test(f.name));
    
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
        <PhotoImporter
          photos={photos}
          onAddFiles={handleAddFiles}
          onClearPhotos={handleClearPhotos}
          onSelectPhoto={(photo) => {
            setSelectedPhoto(photo);
            if (!photo.hasGps && activeTab === 'map') setActiveTab('split');
          }}
          selectedPhotoId={selectedPhoto ? selectedPhoto.id : null}
          selectedDriveFolder={targetDriveFolder}
          onOpenFolderModal={() => setIsDriveFolderOpen(true)}
          isLoggedIn={isLoggedIn}
          onSyncFromDrive={() => handleSyncFromDrive()}
          isSyncing={isSyncing}
          onOpenDetail={(photo) => setDetailPhoto(photo)}
        />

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
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
