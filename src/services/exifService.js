import ExifReader from 'exifreader';
import heic2any from 'heic2any';

/**
 * Suppress third-party unhandled promise warnings
 */
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason && (
      (typeof event.reason === 'string' && event.reason.includes('HEIF')) ||
      (event.reason.message && typeof event.reason.message === 'string' && event.reason.message.includes('HEIF')) ||
      event.reason.code === 1
    )) {
      event.preventDefault();
    }
  });
}

/**
 * Converts DMS (Degrees, Minutes, Seconds) array format or ExifReader tag format to Decimal Degrees
 */
function parseGpsCoordinate(gpsTag, refTag) {
  if (!gpsTag) return null;

  try {
    // If ExifReader provided a direct numeric description or value
    if (typeof gpsTag.description === 'number') {
      let val = gpsTag.description;
      if (refTag && (refTag.value[0] === 'S' || refTag.value[0] === 'W')) {
        val = -val;
      }
      return val;
    }

    // If description is string like "10 deg 46' 36.84\" N"
    if (typeof gpsTag.description === 'string') {
      const parsed = parseFloat(gpsTag.description);
      if (!isNaN(parsed)) {
        let val = parsed;
        if (refTag && (refTag.value[0] === 'S' || refTag.value[0] === 'W')) {
          val = -val;
        }
        return val;
      }
    }

    // If array of rational numbers [[deg, 1], [min, 1], [sec, 100]]
    if (Array.isArray(gpsTag.value) && gpsTag.value.length >= 3) {
      const deg = gpsTag.value[0][0] / gpsTag.value[0][1];
      const min = gpsTag.value[1][0] / gpsTag.value[1][1];
      const sec = gpsTag.value[2][0] / gpsTag.value[2][1];

      let decimal = deg + min / 60 + sec / 3600;
      if (refTag && (refTag.value[0] === 'S' || refTag.value[0] === 'W')) {
        decimal = -decimal;
      }
      return decimal;
    }
  } catch (err) {
    console.warn("Could not parse GPS coordinate:", err);
  }
  return null;
}

/**
 * Format bytes to readable size
 */
export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Creates a clean SVG placeholder data URI for HEIC files if browser cannot render raw HEVC stream
 */
function createSvgPlaceholder(name, hasGps) {
  const color = hasGps ? '#10b981' : '#3b82f6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
      <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0.05"/>
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="url(#bg)" rx="16"/>
    <rect x="12" y="12" width="276" height="276" fill="url(#glow)" rx="12" stroke="rgba(255,255,255,0.08)"/>
    <circle cx="150" cy="115" r="42" fill="${color}" opacity="0.15"/>
    <path d="M150 90 C136 90 125 101 125 115 C125 137 150 155 150 155 C150 155 175 137 175 115 C175 101 164 90 150 90 Z" fill="${color}"/>
    <circle cx="150" cy="115" r="12" fill="#0f172a"/>
    <text x="150" y="195" fill="#f8fafc" font-size="13" font-weight="700" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle">${name.length > 22 ? name.substring(0, 20) + '...' : name}</text>
    <text x="150" y="220" fill="${color}" font-size="12" font-weight="600" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle">📱 HEIC Image (iPhone)</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/**
 * Fast binary extraction of embedded JPEG thumbnail from HEIC/HEIF file buffer
 */
function extractEmbeddedJpeg(uint8Array) {
  if (!uint8Array || uint8Array.length < 100) return null;
  const len = uint8Array.length;
  
  // Search for JPEG SOI marker (0xFF 0xD8 0xFF)
  for (let i = 0; i < len - 4; i++) {
    if (uint8Array[i] === 0xff && uint8Array[i + 1] === 0xd8 && uint8Array[i + 2] === 0xff) {
      const nextByte = uint8Array[i + 3];
      if (nextByte >= 0xc0 && nextByte <= 0xfe) {
        // Search for JPEG EOI marker (0xFF 0xD9)
        const maxEnd = Math.min(len - 1, i + 4000000);
        for (let j = i + 100; j < maxEnd; j++) {
          if (uint8Array[j] === 0xff && uint8Array[j + 1] === 0xd9) {
            const jpegSize = (j + 2) - i;
            if (jpegSize >= 1024 && jpegSize <= 3500000) {
              const slice = uint8Array.subarray(i, j + 2);
              return new Blob([slice], { type: 'image/jpeg' });
            }
          }
        }
      }
    }
  }
  return null;
}

/**
 * Check if the browser can natively decode and display the HEIC file object
 */
function testNativeImageRender(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Decodes HEIC/HEIF files using the latest libheif-js WASM decoder dynamically loaded from jsDelivr CDN
 */
async function decodeHeicWithLibheif(arrayBuffer) {
  try {
    // 1. Dynamically load libheif-js WASM bundle if not already loaded
    if (!window.libheif) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/libheif-js@1.19.8/libheif-wasm/libheif-bundle.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }

    let libheif = window.libheif;
    if (!libheif) throw new Error("libheif not loaded");
    
    // Support function vs object initialization formats
    if (typeof libheif === 'function') {
      libheif = libheif();
    }

    // 2. Initialize decoder
    const decoder = new libheif.HeifDecoder();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // 3. Decode file bytes
    const decodedImages = decoder.decode(uint8Array);
    if (!decodedImages || decodedImages.length === 0) {
      throw new Error("No images found in HEIF file");
    }

    const primaryImage = decodedImages[0];
    const width = primaryImage.get_width();
    const height = primaryImage.get_height();

    // 4. Render to canvas
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.createImageData(width, height);

    // Call display() to populate raw pixels
    const displayData = await new Promise((resolve, reject) => {
      primaryImage.display(imageData, (res) => {
        if (!res) {
          reject(new Error("HEIF display decoding returned null"));
        } else {
          resolve(res);
        }
      });
    });

    ctx.putImageData(displayData, 0, 0);

    // 5. Convert to compact JPEG blob (downscale preview for large images to optimize performance)
    let finalCanvas = canvas;
    if (width > 1200 || height > 1200) {
      const scale = Math.min(1200 / width, 1200 / height);
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = width * scale;
      thumbCanvas.height = height * scale;
      const thumbCtx = thumbCanvas.getContext('2d');
      thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
      finalCanvas = thumbCanvas;
    }

    const jpegBlob = await new Promise((resolve) => {
      finalCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8);
    });

    return jpegBlob;
  } catch (err) {
    console.warn("libheif-js decoding failed:", err);
    return null;
  }
}

function extractVideoGps(uint8Array) {
  const len = uint8Array.length;
  // Look for "©xyz" (0xa9 0x78 0x79 0x7a) or "xyz " (0x78 0x79 0x7a 0x20)
  for (let i = 0; i < len - 40; i++) {
    if (
      (uint8Array[i] === 0xa9 && uint8Array[i + 1] === 0x78 && uint8Array[i + 2] === 0x79 && uint8Array[i + 3] === 0x7a) ||
      (uint8Array[i] === 0x78 && uint8Array[i + 1] === 0x79 && uint8Array[i + 2] === 0x7a && uint8Array[i + 3] === 0x20)
    ) {
      const chunk = uint8Array.subarray(i + 8, i + 40);
      const text = new TextDecoder('utf-8').decode(chunk);
      // Regex matches ISO 6709 coordinates like +10.7769+106.7009/
      const match = text.match(/([+-]\d+\.\d+)([+-]\d+\.\d+)/);
      if (match) {
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        if (!isNaN(lat) && !isNaN(lng)) {
          return { latitude: lat, longitude: lng };
        }
      }
    }
  }
  return null;
}

/**
 * Extracts EXIF metadata & GPS location from a photo file
 */
export async function parseImageMetadata(file) {
  const photoData = {
    id: `photo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    file: file,
    name: file.name,
    size: file.size,
    sizeFormatted: formatBytes(file.size),
    type: file.type || 'image/jpeg',
    lastModified: new Date(file.lastModified).toLocaleString('vi-VN'),
    previewUrl: null,
    hasGps: false,
    latitude: null,
    longitude: null,
    altitude: null,
    dateTimeOriginal: null,
    make: 'Apple',
    model: 'iPhone',
    iso: null,
    focalLength: null,
    isVideo: false
  };

  const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|m4v|quicktime)$/i.test(file.name);
  photoData.isVideo = isVideo;

  if (isVideo) {
    try {
      // Only scan first 15MB for performance
      const sliceSize = Math.min(file.size, 15 * 1024 * 1024);
      const blobSlice = file.slice(0, sliceSize);
      const arrayBuffer = await blobSlice.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      const gps = extractVideoGps(uint8Array);
      if (gps) {
        photoData.latitude = gps.latitude;
        photoData.longitude = gps.longitude;
        photoData.hasGps = true;
      }
      if (file.name.toLowerCase().endsWith('.mov') || file.type === 'video/quicktime') {
        const fileBuffer = await file.arrayBuffer();
        const mp4Blob = new Blob([fileBuffer], { type: 'video/mp4' });
        photoData.previewUrl = URL.createObjectURL(mp4Blob);
      } else {
        photoData.previewUrl = URL.createObjectURL(file);
      }
      photoData.make = 'Apple';
      photoData.model = 'iPhone Video';
      photoData.dateTimeOriginal = photoData.lastModified;
      return photoData;
    } catch (e) {
      console.warn("Failed parsing video metadata:", e);
      photoData.previewUrl = URL.createObjectURL(file);
      return photoData;
    }
  }

  const isHeic = /\.heic$|\.heif$/i.test(file.name) || (file.type && (file.type.includes('heic') || file.type.includes('heif')));

  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Use ExifReader for metadata
    const tags = ExifReader.load(arrayBuffer, { expanded: true });
    
    // Check GPS data
    if (tags.gps && tags.gps.Latitude !== undefined && tags.gps.Longitude !== undefined) {
      photoData.latitude = typeof tags.gps.Latitude === 'number' ? tags.gps.Latitude : parseFloat(tags.gps.Latitude);
      photoData.longitude = typeof tags.gps.Longitude === 'number' ? tags.gps.Longitude : parseFloat(tags.gps.Longitude);
      photoData.altitude = tags.gps.Altitude || null;
      photoData.hasGps = true;
    } else if (tags.exif) {
      const lat = parseGpsCoordinate(tags.exif.GPSLatitude, tags.exif.GPSLatitudeRef);
      const lng = parseGpsCoordinate(tags.exif.GPSLongitude, tags.exif.GPSLongitudeRef);
      if (lat !== null && lng !== null) {
        photoData.latitude = lat;
        photoData.longitude = lng;
        photoData.hasGps = true;
      }
    }

    // Camera Model
    if (tags.exif) {
      if (tags.exif.Make) photoData.make = tags.exif.Make.description || tags.exif.Make.value;
      if (tags.exif.Model) photoData.model = tags.exif.Model.description || tags.exif.Model.value;
      if (tags.exif.DateTimeOriginal) {
        photoData.dateTimeOriginal = tags.exif.DateTimeOriginal.description || tags.exif.DateTimeOriginal.value;
      }
    }

    // --- STEP 1: Test native browser rendering (Safari / iOS / macOS / Edge HEVC) ---
    if (isHeic) {
      const nativeUrl = await testNativeImageRender(file);
      if (nativeUrl) {
        photoData.previewUrl = nativeUrl;
      }
    }

    // --- STEP 2: Try ExifReader embedded JPEG thumbnail tag ---
    if (!photoData.previewUrl) {
      const thumbnailObj = tags.thumbnail || tags.Thumbnail || (tags.exif && tags.exif.Thumbnail);
      if (thumbnailObj) {
        if (thumbnailObj instanceof Uint8Array || thumbnailObj instanceof ArrayBuffer) {
          photoData.previewUrl = URL.createObjectURL(new Blob([thumbnailObj], { type: 'image/jpeg' }));
        } else if (thumbnailObj.image && (thumbnailObj.image instanceof Uint8Array || thumbnailObj.image instanceof ArrayBuffer)) {
          photoData.previewUrl = URL.createObjectURL(new Blob([thumbnailObj.image], { type: 'image/jpeg' }));
        } else if (thumbnailObj.value) {
          if (thumbnailObj.value instanceof Uint8Array || thumbnailObj.value instanceof ArrayBuffer) {
            photoData.previewUrl = URL.createObjectURL(new Blob([thumbnailObj.value], { type: 'image/jpeg' }));
          } else if (Array.isArray(thumbnailObj.value)) {
            photoData.previewUrl = URL.createObjectURL(new Blob([new Uint8Array(thumbnailObj.value)], { type: 'image/jpeg' }));
          }
        } else if (thumbnailObj.base64) {
          photoData.previewUrl = `data:image/jpeg;base64,${thumbnailObj.base64}`;
        }
      }
    }

    // --- STEP 3: Binary embedded JPEG extraction (for iPhone HEIC captures) ---
    if (!photoData.previewUrl && isHeic) {
      const embeddedJpegBlob = extractEmbeddedJpeg(uint8Array);
      if (embeddedJpegBlob) {
        photoData.previewUrl = URL.createObjectURL(embeddedJpegBlob);
      }
    }

    // --- STEP 4: libheif-js modern WASM decoder ---
    if (!photoData.previewUrl && isHeic) {
      const libheifBlob = await decodeHeicWithLibheif(arrayBuffer);
      if (libheifBlob) {
        photoData.previewUrl = URL.createObjectURL(libheifBlob);
      }
    }

    // --- STEP 5: Attempt heic2any WASM conversion to JPEG ---
    if (!photoData.previewUrl && isHeic) {
      try {
        const heicBlob = new Blob([arrayBuffer], { type: 'image/heic' });
        const converted = await heic2any({
          blob: heicBlob,
          toType: 'image/jpeg',
          quality: 0.7
        });
        const blob = Array.isArray(converted) ? converted[0] : converted;
        if (blob) {
          photoData.previewUrl = URL.createObjectURL(blob);
        }
      } catch (err) {
        // Silently catch conversion failure
      }
    }
  } catch (error) {
    console.info(`No EXIF or error reading EXIF for ${file.name}:`, error);
  }

  // --- STEP 6: Fallback: native Blob URL for JPG/PNG or SVG placeholder ---
  if (!photoData.previewUrl) {
    if (isHeic) {
      photoData.previewUrl = createSvgPlaceholder(file.name, photoData.hasGps);
    } else {
      photoData.previewUrl = URL.createObjectURL(file);
    }
  }

  return photoData;
}
