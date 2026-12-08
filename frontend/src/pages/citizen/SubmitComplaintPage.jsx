import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, AlertCircle, CheckCircle2 } from 'lucide-react';
import CitizenLayout from './CitizenLayout';
import LocationPickerMap from '../../components/LocationPickerMap';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES } from '../../constants/domain';

export default function SubmitComplaintPage() {
  const navigate = useNavigate();

  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState({ latitude: null, longitude: null, address: '' });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Photograph must be smaller than 5 MB.');
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!imageFile) {
      setError('Please upload a photograph of the garbage or sanitation issue.');
      return;
    }
    if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
      setError('Please retrieve your GPS location or click on the map to mark the location.');
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('description', description);
    formData.append('latitude', String(location.latitude));
    formData.append('longitude', String(location.longitude));
    formData.append('address', location.address || '');
    formData.append('complaintImage', imageFile);

    setSubmitting(true);
    try {
      const { data } = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/citizen/complaints/${data.complaint._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CitizenLayout title="Submit Sanitation Complaint">
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">1. Issue Details</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Complaint Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Detailed Description
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the waste issue, severity, and any helpful landmark details..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Upload Photograph (JPEG, PNG, or WebP, max 5 MB)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30 transition">
              <UploadCloud className="w-7 h-7 text-slate-400 mb-2" />
              <span className="text-xs font-semibold text-slate-700">
                {imageFile ? imageFile.name : 'Click to select complaint photograph'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {previewUrl && (
              <div className="mt-3">
                <img
                  src={previewUrl}
                  alt="Complaint preview"
                  className="h-48 w-auto rounded-lg border border-slate-200 object-cover"
                />
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">2. Exact Location</h2>
          <LocationPickerMap
            latitude={location.latitude}
            longitude={location.longitude}
            address={location.address}
            onLocationChange={setLocation}
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </CitizenLayout>
  );
}
