import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Navigation, MapPin } from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../constants/domain';
import '../utils/leafletSetup';

export default function LocationViewerMap({
  latitude,
  longitude,
  address,
  title = 'Complaint Location',
  showNavigateButton = false,
  markers = null,
  heightClass = 'h-72',
}) {
  const validSingle = Number.isFinite(latitude) && Number.isFinite(longitude);
  const center = validSingle
    ? [latitude, longitude]
    : markers && markers.length > 0
      ? [markers[0].latitude, markers[0].longitude]
      : [17.385, 78.4867];

  return (
    <div className="space-y-3">
      <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-slate-200`}>
        <MapContainer center={center} zoom={validSingle ? 16 : 12} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {markers ? (
            markers.map((item) => (
              <Marker key={item.id} position={[item.latitude, item.longitude]}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-slate-600">{item.category}</p>
                    {item.address && <p className="text-slate-500">{item.address}</p>}
                    <a
                      href={getGoogleMapsDirectionsUrl(item.latitude, item.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-emerald-700 font-semibold underline"
                    >
                      Navigate in Google Maps
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))
          ) : validSingle ? (
            <Marker position={[latitude, longitude]}>
              <Popup>
                <div className="text-xs">
                  <p className="font-semibold text-slate-900">{title}</p>
                  {address && <p className="text-slate-600 mt-0.5">{address}</p>}
                </div>
              </Popup>
            </Marker>
          ) : null}
        </MapContainer>
      </div>

      {validSingle && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
          <div className="flex items-start gap-2 text-xs text-slate-700">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-slate-900">{address || 'Address not provided'}</p>
              <p className="text-slate-500 mt-0.5">
                Coordinates: {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </p>
            </div>
          </div>

          {showNavigateButton && (
            <a
              href={getGoogleMapsDirectionsUrl(latitude, longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
            >
              <Navigation className="w-3.5 h-3.5" />
              Navigate
            </a>
          )}
        </div>
      )}
    </div>
  );
}
