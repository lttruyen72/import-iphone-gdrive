import React, { useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import { Compass } from 'lucide-react';

export default function PhotoMap({ photos, selectedPhoto, onSelectPhoto, onOpenDetail }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markerMapRef = useRef(new Map());

  // Filter photos that have GPS coordinates
  const geotaggedPhotos = useMemo(() => {
    return photos.filter((p) => p.hasGps && p.latitude !== null && p.longitude !== null);
  }, [photos]);

  // Photo IDs fingerprint key to detect actual photo collection updates
  const photosKey = useMemo(() => {
    return geotaggedPhotos.map((p) => `${p.id}_${p.latitude}_${p.longitude}`).join('|');
  }, [geotaggedPhotos]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [10.7769, 106.7009], // Default: Ho Chi Minh City
        zoom: 12,
        zoomControl: false,
        preferCanvas: true // High performance rendering
      });

      // Dark Mode Map Tile Layer (CartoDB Dark Matter / Voyager)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);

      mapInstanceRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }
  }, []);

  // Update markers on photo collection change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    // Clear old marker map
    const existingMarkers = markerMapRef.current;
    markersLayer.clearLayers();
    existingMarkers.clear();

    if (geotaggedPhotos.length === 0) return;

    const bounds = L.latLngBounds([]);

    geotaggedPhotos.forEach((photo) => {
      const lat = photo.latitude;
      const lng = photo.longitude;
      bounds.extend([lat, lng]);

      const isSelected = selectedPhoto && selectedPhoto.id === photo.id;

      const fallbackUrl = photo.fallbackSvg || 'data:image/svg+xml;charset=utf-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"%3E%3Crect width="300" height="200" fill="%231e293b" rx="8"/%3E%3Cpath d="M150 70c-11 0-20 9-20 20 0 16 20 30 20 30s20-14 20-30c0-11-9-20-20-20z" fill="%233b82f6"/%3E%3C/svg%3E';
      const displayDate = (photo.dateTimeOriginal && photo.dateTimeOriginal !== 'Invalid Date') 
        ? photo.dateTimeOriginal 
        : (photo.lastModified && photo.lastModified !== 'Invalid Date' ? photo.lastModified : 'Ảnh từ Drive');

      // Custom HTML Marker Pin
      const customIcon = L.divIcon({
        className: 'custom-photo-pin',
        html: `
          <div id="pin-${photo.id}" style="
            width: ${isSelected ? '46px' : '38px'};
            height: ${isSelected ? '46px' : '38px'};
            border-radius: 50%;
            border: ${isSelected ? '4px solid #10b981' : '3px solid #3b82f6'};
            box-shadow: ${isSelected ? '0 0 20px rgba(16, 185, 129, 0.8)' : '0 4px 12px rgba(0,0,0,0.5)'};
            background-color: #1e293b;
            overflow: hidden;
            cursor: pointer;
            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
            transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
          ">
            <img 
              src="${photo.previewUrl}" 
              onerror="this.onerror=null; this.src='${fallbackUrl}';" 
              style="width: 100%; height: 100%; object-fit: cover; display: block;" 
              alt=""
            />
            ${photo.isVideo ? `
              <div style="
                position: absolute;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 8px;
                background: rgba(15, 23, 42, 0.75);
                border-radius: 50%;
                width: 15px;
                height: 15px;
                border: 1px solid rgba(255,255,255,0.2);
              ">▶</div>
            ` : ''}
          </div>
        `,
        iconSize: isSelected ? [46, 46] : [38, 38],
        iconAnchor: isSelected ? [23, 23] : [19, 19]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      const isLocalVideo = photo.isVideo && photo.previewUrl.startsWith('blob:');
      const popupMedia = isLocalVideo
        ? `
          <div style="position: relative; height: 140px; background: #000; overflow: hidden;">
            <video src="${photo.previewUrl}" muted autoplay loop playsinline style="width: 100%; height: 140px; object-fit: cover; display: block;"></video>
            <div style="position: absolute; bottom: 8px; right: 8px; background: rgba(15,23,42,0.8); color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 0.65rem; font-weight: bold; border: 1px solid rgba(255,255,255,0.1)">VIDEO</div>
          </div>
        `
        : `
          <div style="position: relative; height: 140px; background: #000; overflow: hidden;">
            <img src="${photo.previewUrl}" class="map-popup-img" alt="${photo.name}" onerror="this.onerror=null; this.src='${fallbackUrl}';" style="width: 100%; height: 140px; object-fit: cover; display: block;" />
            ${photo.isVideo ? `
              <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.25);">
                <div style="background: rgba(15,23,42,0.85); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 14px; border: 1px solid rgba(255,255,255,0.3)">▶</div>
              </div>
            ` : ''}
          </div>
        `;

      // Popup Content
      const popupHtml = `
        <div class="map-popup-card">
          ${popupMedia}
          <div class="map-popup-body">
            <div class="map-popup-title">${photo.name}</div>
            <div class="map-popup-sub">📅 ${displayDate}</div>
            <div class="map-popup-sub">📱 ${photo.make} ${photo.model}</div>
            <div class="map-popup-sub" style="color: #10b981; font-weight: 600; margin-top: 4px;">
              📍 ${lat.toFixed(5)}, ${lng.toFixed(5)}
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 240 });
      marker.on('click', () => {
        if (onSelectPhoto) onSelectPhoto(photo);
      });

      // Bind click handler for the image inside the popup
      marker.on('popupopen', () => {
        setTimeout(() => {
          const imgEl = document.querySelector(`.map-popup-img[alt="${photo.name}"]`);
          if (imgEl) {
            imgEl.style.cursor = 'zoom-in';
            const handleImgClick = () => {
              if (onOpenDetail) onOpenDetail(photo);
            };
            imgEl.addEventListener('click', handleImgClick);
          }
        }, 80);
      });

      markersLayer.addLayer(marker);
      existingMarkers.set(photo.id, marker);
    });

    // Fit map bounds to encompass all photo markers
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16, animate: true, duration: 0.8 });
    }
  }, [photosKey]); // Only re-render markers when photos list actually changes!

  // Fast selection highlight & flyTo without destroying/rebuilding map markers
  useEffect(() => {
    if (!selectedPhoto || !selectedPhoto.hasGps || !mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const targetMarker = markerMapRef.current.get(selectedPhoto.id);

    if (targetMarker) {
      targetMarker.openPopup();
    }

    map.flyTo([selectedPhoto.latitude, selectedPhoto.longitude], 16, {
      duration: 0.8,
      easeLinearity: 0.25
    });
  }, [selectedPhoto]);

  return (
    <div className="map-view-container">
      <div id="leaflet-map" ref={mapContainerRef} />

      {geotaggedPhotos.length === 0 && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'rgba(15, 23, 42, 0.85)',
            backdropFilter: 'blur(12px)',
            padding: '24px 32px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            textAlign: 'center',
            zIndex: 10,
            pointerEvents: 'none'
          }}
        >
          <Compass size={44} style={{ color: 'var(--primary)', marginBottom: '12px' }} />
          <h3 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>Chưa có ảnh nào có vị trí GPS</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Hãy import ảnh được chụp bằng iPhone có bật vị trí (Location Services).
          </p>
        </div>
      )}
    </div>
  );
}

