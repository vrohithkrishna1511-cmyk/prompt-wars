import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MapPin {
  id: string;
  title: string;
  type: 'lost' | 'found' | 'selected';
  lat: number;
  lng: number;
  subtitle?: string;
}

export function CampusMap({
  pins = [],
  center = { lat: 37.4278, lng: -122.1704 },
  height = '280px',
  interactivePick = false,
  onPick,
}: {
  pins?: MapPin[];
  center?: { lat: number; lng: number };
  height?: string;
  interactivePick?: boolean;
  onPick?: (coords: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    if (interactivePick && onPick) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPick({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    pins.forEach((pin) => {
      if (typeof pin.lat !== 'number' || typeof pin.lng !== 'number') return;
      const color =
        pin.type === 'lost' ? '#F0445E' : pin.type === 'found' ? '#3155D9' : '#FF6B35';

      const marker = L.circleMarker([pin.lat, pin.lng], {
        radius: pin.type === 'selected' ? 10 : 8,
        fillColor: color,
        color: '#202020',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95,
      });

      marker.bindPopup(
        `<div style="font-family: Inter, sans-serif; min-width: 140px; color: #202020;">
          <strong style="font-size: 12px;">${pin.title}</strong>
          ${pin.subtitle ? `<div style="font-size: 11px; color: #77716B; margin-top: 2px;">${pin.subtitle}</div>` : ''}
        </div>`
      );
      marker.addTo(layer);
    });

    if (pins.length === 1) {
      map.setView([pins[0].lat, pins[0].lng], map.getZoom());
    }
  }, [pins]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-2xl overflow-hidden border-2 border-[#E8DCCB] dark:border-[#3A322B] z-0"
    />
  );
}
