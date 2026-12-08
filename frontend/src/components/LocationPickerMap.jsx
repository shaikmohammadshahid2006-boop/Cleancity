import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, MapPin, Loader2 } from 'lucide-react';
import '../utils/leafletSetup';

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, Math.max(map.getZoom(), 15));
    }
  }, [center, map]);
  return null;
}

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}`,
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );
    if (!response.ok) return '';
    const data = await response.json();
    return data.display_name || '';
  } catch {
    return '';
  }
}

export default function LocationPickerMap({
  latitude,
  longitude,
  address,
  onLocationChange,
}) {
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  const defaultCenter = [17.385, 78.4867];
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude);
  const mapCenter = hasCoords ? [latitude, longitude] : defaultCenter;

  const updateCoordinates = async (lat, lng) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    onLocationChange({
      latitude: roundedLat,
      longitude: roundedLng,
      address,
    });

    setGeocoding(true);
    const resolvedAddress = await reverseGeocode(roundedLat, roundedLng);
    setGeocoding(false);

    if (resolvedAddress) {
      onLocationChange({
        latitude: roundedLat,
        longitude: roundedLng,
        address: resolvedAddress,
      });
    }
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported by your browser. Click the map to place a pin.');
      return;
    }
    setLocating(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLocating(false);
        await updateCoordinates(position.coords.latitude, position.coords.longitude);
        setGeoMessage('GPS location retrieved. You can drag the pin to adjust.');
      },
      () => {
        setLocating(false);
        setGeoMessage('Location permission denied or unavailable. Click directly on the map to select a spot.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span>Click anywhere on the map or drag the marker to pinpoint the issue.</span>
        </div>
        <button
          type="button"
          onClick={handleUseGPS}
          disabled={locating}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
          {locating ? 'Detecting GPS...' : 'Use My GPS Location'}
        </button>
      </div>

      {geoMessage && (
        <p className="text-xs px-3 py-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
          {geoMessage}
        </p>
      )}

      <div className="h-72 w-full rounded-xl overflow-hidden border border-slate-200 shadow-xs">
        <MapContainer center={mapCenter} zoom={hasCoords ? 16 : 12} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap center={hasCoords ? [latitude, longitude] : null} />
          <ClickHandler onSelect={updateCoordinates} />
          {hasCoords && (
            <Marker
              position={[latitude, longitude]}
              draggable
              eventHandlers={{
                dragend(e) {
                  const pos = e.target.getLatLng();
                  updateCoordinates(pos.lat, pos.lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Latitude</label>
          <input
            type="text"
            readOnly
            value={hasCoords ? latitude : ''}
            placeholder="Select on map or GPS"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Longitude</label>
          <input
            type="text"
            readOnly
            value={hasCoords ? longitude : ''}
            placeholder="Select on map or GPS"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-medium text-slate-600">
            Location Address / Landmark
          </label>
          {geocoding && (
            <span className="text-[11px] text-emerald-700 flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" /> Looking up address...
            </span>
          )}
        </div>
        <input
          type="text"
          value={address}
          onChange={(e) =>
            onLocationChange({
              latitude,
              longitude,
              address: e.target.value,
            })
          }
          placeholder="Street name, ward, or nearby landmark"
          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
    </div>
  );
}
