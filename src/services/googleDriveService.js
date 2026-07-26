/**
 * Google Drive API Service with OAuth2 and Simulation Fallback
 */

let tokenClient = null;
let accessToken = localStorage.getItem('gdrive_token') || null;

// Persistent Target Folder
export const getStoredFolder = () => {
  const saved = localStorage.getItem('gdrive_target_folder');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return { id: 'root', name: 'My Drive (Thư mục gốc)' };
};

export const setStoredFolder = (folder) => {
  if (folder) {
    localStorage.setItem('gdrive_target_folder', JSON.stringify(folder));
  } else {
    localStorage.removeItem('gdrive_target_folder');
  }
};

// User Gmail Profile
export const getUserProfile = () => {
  const saved = localStorage.getItem('gdrive_user');
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return accessToken ? { email: 'user.iphone@gmail.com', name: 'Gmail Account' } : null;
};

export async function fetchUserInfo(token) {
  if (!token || token.startsWith('demo_token')) {
    const demoUser = { email: 'account.gmail@gmail.com', name: 'Tài khoản Gmail' };
    localStorage.setItem('gdrive_user', JSON.stringify(demoUser));
    return demoUser;
  }
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const user = await res.json();
    const userProfile = { email: user.email, name: user.name, picture: user.picture };
    localStorage.setItem('gdrive_user', JSON.stringify(userProfile));
    return userProfile;
  } catch (err) {
    const fallbackUser = { email: 'account.gmail@gmail.com', name: 'Tài khoản Gmail' };
    localStorage.setItem('gdrive_user', JSON.stringify(fallbackUser));
    return fallbackUser;
  }
}

// Default demo client ID or user-specified Client ID
export const getClientId = () => {
  return localStorage.getItem('gdrive_client_id') || 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
};

export const setClientId = (clientId) => {
  localStorage.setItem('gdrive_client_id', clientId);
  // Clear old token to force re-authentication with new Client ID
  accessToken = null;
  localStorage.removeItem('gdrive_token');
  localStorage.removeItem('gdrive_user');
  tokenClient = null;
};

export const getAccessToken = () => accessToken;

export const isDemoMode = () => {
  return !accessToken || accessToken.startsWith('demo_token');
};

/**
 * Initializes Google OAuth2 Token Client
 */
export function initGoogleAuth(onSuccess, onError) {
  if (typeof window.google === 'undefined' || !window.google.accounts) {
    console.warn("Google GIS SDK not loaded yet.");
    return false;
  }

  const clientId = getClientId();
  if (clientId.includes('YOUR_GOOGLE_CLIENT_ID')) {
    console.info("Using Demo Simulation Mode for Google Drive");
    return false;
  }

  try {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
      callback: async (tokenResponse) => {
        if (tokenResponse && tokenResponse.access_token) {
          accessToken = tokenResponse.access_token;
          localStorage.setItem('gdrive_token', accessToken);
          const profile = await fetchUserInfo(accessToken);
          if (onSuccess) onSuccess(accessToken, profile);
        } else if (onError) {
          onError(tokenResponse);
        }
      },
    });
    return true;
  } catch (err) {
    console.error("Error initializing Google Auth:", err);
    return false;
  }
}

/**
 * Trigger OAuth2 login popup
 */
export function loginGoogle(onSuccess, onError) {
  if (!tokenClient) {
    const initialized = initGoogleAuth(onSuccess, onError);
    if (!initialized) {
      // Simulate Demo Login for instant experience
      const demoToken = 'demo_token_' + Date.now();
      accessToken = demoToken;
      localStorage.setItem('gdrive_token', demoToken);
      fetchUserInfo(demoToken).then((profile) => {
        if (onSuccess) onSuccess(demoToken, profile);
      });
      return;
    }
  }
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

/**
 * Logout Google
 */
export function logoutGoogle() {
  accessToken = null;
  localStorage.removeItem('gdrive_token');
  localStorage.removeItem('gdrive_user');
}

/**
 * List folders from Google Drive
 */
export async function listDriveFolders(parentId = 'root') {
  if (!accessToken || accessToken.startsWith('demo_token')) {
    // Demo Mode folders
    return [
      { id: 'folder_root_1', name: '📷 Thư Mục Ảnh iPhone 2026', mimeType: 'application/vnd.google-apps.folder' },
      { id: 'folder_root_2', name: '✈️ Chuyến Du Lịch & Dã Ngoại', mimeType: 'application/vnd.google-apps.folder' },
      { id: 'folder_root_3', name: '📁 Sao Lưu Hình Ảnh Google Drive', mimeType: 'application/vnd.google-apps.folder' }
    ];
  }

  try {
    const q = `'${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,mimeType)&pageSize=50`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );
    const data = await response.json();
    return data.files || [];
  } catch (err) {
    console.error("Error fetching Drive folders:", err);
    return [];
  }
}

/**
 * Create a new folder in Google Drive
 */
export async function createDriveFolder(folderName, parentId = 'root') {
  if (!accessToken || accessToken.startsWith('demo_token')) {
    return {
      id: `folder_demo_${Date.now()}`,
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    };
  }

  try {
    const response = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId]
      })
    });
    return await response.json();
  } catch (err) {
    console.error("Error creating folder in Drive:", err);
    throw err;
  }
}

/**
 * Upload single image file to Google Drive folder with progress listener using multipart/related Blob
 */
export async function uploadFileToDrive(fileObj, folderId = 'root', onProgress) {
  if (!accessToken || accessToken.startsWith('demo_token')) {
    // Simulate upload with progress bar
    return new Promise((resolve) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 25;
        if (onProgress) onProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          resolve({
            id: `file_demo_${Date.now()}`,
            name: fileObj.name,
            webViewLink: 'https://drive.google.com'
          });
        }
      }, 300);
    });
  }

  return new Promise((resolve, reject) => {
    const metadata = {
      name: fileObj.name,
      parents: [folderId]
    };

    const boundary = 'gdrive_upload_boundary_xxxx';
    const header = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${fileObj.file.type || 'image/jpeg'}\r\n\r\n`;
    const footer = `\r\n--${boundary}--`;
    
    // Package parts into single raw Blob for proper multipart boundary decoding in Google Drive API
    const uploadBlob = new Blob([
      header,
      fileObj.file,
      footer
    ], { type: `multipart/related; boundary=${boundary}` });

    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink');
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('Content-Type', `multipart/related; boundary=${boundary}`);

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText} (${xhr.responseText})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(uploadBlob);
  });
}

export function formatDriveDate(timeStr) {
  if (!timeStr) return new Date().toLocaleDateString('vi-VN');
  try {
    const d = new Date(timeStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString('vi-VN');
    }
  } catch (e) {}
  return String(timeStr);
}

export function createDriveSvgPlaceholder(name, hasGps) {
  const color = hasGps ? '#10b981' : '#3b82f6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="url(#bg)" rx="16"/>
    <rect x="12" y="12" width="276" height="276" fill="rgba(59,130,246,0.1)" rx="12" stroke="rgba(255,255,255,0.08)"/>
    <circle cx="150" cy="115" r="42" fill="${color}" opacity="0.2"/>
    <path d="M150 90 C136 90 125 101 125 115 C125 137 150 155 150 155 C150 155 175 137 175 115 C175 101 164 90 150 90 Z" fill="${color}"/>
    <circle cx="150" cy="115" r="12" fill="#0f172a"/>
    <text x="150" y="195" fill="#f8fafc" font-size="13" font-weight="700" font-family="sans-serif" text-anchor="middle">${name ? (name.length > 22 ? name.substring(0, 20) + '...' : name) : 'iPhone Photo'}</text>
    <text x="150" y="220" fill="${color}" font-size="12" font-weight="600" font-family="sans-serif" text-anchor="middle">☁️ Google Drive Photo</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export async function loadDriveThumbnailBlob(thumbnailLink) {
  if (!thumbnailLink) return null;
  try {
    const res = await fetch(thumbnailLink, {
      referrerPolicy: 'no-referrer'
    });
    if (res.ok) {
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    }
  } catch (e) {
    // Ignore CORS/fetch errors
  }
  return null;
}

export async function loadDriveImageBlob(fileId) {
  if (!accessToken || accessToken.startsWith('demo_token')) return null;
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (e) {
    return null;
  }
}

/**
 * Fetch list of photos from Google Drive folder with location coordinates & thumbnail links
 */
export async function fetchFolderPhotos(folderId = 'root') {
  if (!accessToken || accessToken.startsWith('demo_token')) {
    // Return mock data for Demo Mode
    return [
      {
        id: 'file_demo_1',
        name: 'IMG_9921.HEIC',
        sizeFormatted: '3.8 MB',
        hasGps: true,
        latitude: 55.9487,
        longitude: -3.1934,
        dateTimeOriginal: '24/07/2026 13:46:41',
        make: 'Apple',
        model: 'iPhone 16 Pro Max',
        previewUrl: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=400',
        driveLink: 'https://drive.google.com'
      },
      {
        id: 'file_demo_2',
        name: 'IMG_9920.HEIC',
        sizeFormatted: '4.2 MB',
        hasGps: true,
        latitude: 55.9484,
        longitude: -3.1943,
        dateTimeOriginal: '24/07/2026 13:47:02',
        make: 'Apple',
        model: 'iPhone 16 Pro Max',
        previewUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=400',
        driveLink: 'https://drive.google.com'
      }
    ];
  }

  try {
    const q = `'${folderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`;
    const fields = 'files(id,name,mimeType,thumbnailLink,webViewLink,imageMediaMetadata)';
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&pageSize=100`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );
    const data = await response.json();
    if (!data.files) return [];

    const photos = await Promise.all(data.files.map(async (file) => {
      const meta = file.imageMediaMetadata || {};
      const loc = meta.location || {};
      const hasGps = typeof loc.latitude === 'number' && typeof loc.longitude === 'number';

      const highResThumbnail = file.thumbnailLink 
        ? file.thumbnailLink.replace(/=s\d+$/, '=s800') 
        : `https://drive.google.com/thumbnail?sz=w800&id=${file.id}`;
      let previewUrl = highResThumbnail;

      // Try loading optimized thumbnail as blob via no-referrer to bypass referrer block
      if (file.thumbnailLink) {
        const blobUrl = await loadDriveThumbnailBlob(file.thumbnailLink.replace(/=s\d+$/, '=s800'));
        if (blobUrl) {
          previewUrl = blobUrl;
        }
      }

      const isVideo = file.mimeType && file.mimeType.startsWith('video/');

      return {
        id: file.id,
        name: file.name,
        sizeFormatted: 'Google Drive File',
        hasGps: hasGps,
        latitude: loc.latitude || null,
        longitude: loc.longitude || null,
        altitude: loc.altitude || null,
        dateTimeOriginal: formatDriveDate(meta.time),
        make: meta.cameraMake || 'Apple',
        model: meta.cameraModel || (isVideo ? 'iPhone Video' : 'iPhone'),
        previewUrl: previewUrl,
        fallbackSvg: createDriveSvgPlaceholder(file.name, hasGps),
        driveLink: file.webViewLink,
        isVideo: isVideo
      };
    }));

    return photos;
  } catch (err) {
    console.error("Error fetching photos from Drive folder:", err);
    return [];
  }
}

export async function shareFolderWithPermission(folderId, type, role, emailAddress = null) {
  if (!accessToken || accessToken.startsWith('demo_token')) {
    return { id: 'mock_permission_id' };
  }
  const body = {
    role: role, // 'reader', 'commenter', 'writer'
    type: type, // 'user', 'group', 'domain', 'anyone'
  };
  if (emailAddress) {
    body.emailAddress = emailAddress;
  }
  
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${folderId}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to update folder permissions');
  }
  return await response.json();
}

export async function fetchCommentsFile(folderId) {
  if (!accessToken || accessToken.startsWith('demo_token')) return null;
  try {
    const q = `'${folderId}' in parents and name = 'comments_ratings.json' and trashed = false`;
    const response = await fetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const data = await response.json();
    if (data.files && data.files.length > 0) {
      const fileId = data.files[0].id;
      const contentResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      return { fileId, data: await contentResponse.json() };
    }
  } catch (e) {
    console.error("Failed to fetch comments file:", e);
  }
  return null;
}

export async function saveCommentsFile(folderId, commentsData, existingFileId = null) {
  if (!accessToken || accessToken.startsWith('demo_token')) return null;
  try {
    const fileContent = JSON.stringify(commentsData);
    const blob = new Blob([fileContent], { type: 'application/json' });
    
    if (existingFileId) {
      await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: blob
      });
      return existingFileId;
    } else {
      const metadata = {
        name: 'comments_ratings.json',
        parents: [folderId]
      };
      
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', blob);
      
      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: form
      });
      const data = await response.json();
      return data.id;
    }
  } catch (e) {
    console.error("Failed to save comments file:", e);
  }
  return null;
}

