import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, UploadCloud, X, MapPin } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { GlassCard } from '../components/ui/Primitives';
import { CampusMap } from '../components/maps/CampusMap';
import { apiRequest } from '../lib/api';
import { CAMPUS_PRESET_LOCATIONS } from '../lib/utils';
import { ITEM_CATEGORIES } from '../types';
import { useToast } from '../context/ToastContext';

export function ReportFoundPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [distinguishingFeatures, setDistinguishingFeatures] = useState('');
  const [privateInspectionNotes, setPrivateInspectionNotes] = useState('');
  const [dateFound, setDateFound] = useState(() => new Date().toISOString().slice(0, 10));
  const [approximateTime, setApproximateTime] = useState('Evening (7:00 PM)');
  const [locationName, setLocationName] = useState('Main Science Library');
  const [building, setBuilding] = useState('3rd Floor Study Pods');
  const [storageLocation, setStorageLocation] = useState('Central Security & Lost Property Desk');
  const [coords, setCoords] = useState({ lat: 37.4278, lng: -122.1704 });
  const [contactPreference, setContactPreference] = useState('in-app');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [containsSensitiveIdInfo, setContainsSensitiveIdInfo] = useState(false);
  const [images, setImages] = useState<string[]>([]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).slice(0, 5).forEach((f) => formData.append('images', f));
      const res = await apiRequest<{ urls: string[] }>('/api/items/upload', {
        method: 'POST',
        body: formData,
      });
      setImages((prev) => [...prev, ...(res.urls || [])].slice(0, 5));
      addToast({ title: 'Photos attached', variant: 'success' });
    } catch (err: any) {
      addToast({ title: 'Upload failed', description: err.message, variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ matchesCreated: number; topConfidence: number }>(
        '/api/items/found',
        {
          method: 'POST',
          body: JSON.stringify({
            title,
            category,
            brand,
            color,
            description,
            distinguishingFeatures,
            privateInspectionNotes,
            dateFound,
            approximateTime,
            location: {
              name: locationName,
              building,
              coordinates: coords,
            },
            storageLocation,
            contactPreference,
            isAnonymous,
            containsSensitiveIdInfo,
            images,
          }),
        }
      );

      addToast({
        title: 'Found submission logged!',
        description:
          res.matchesCreated > 0
            ? `Matchmaking Agent linked ${res.matchesCreated} lost report(s) (top ${res.topConfidence}%).`
            : 'Report indexed safely with PII protection.',
        variant: 'success',
      });
      navigate('/dashboard/matches');
    } catch (err: any) {
      addToast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report Found Item"
      subtitle="Submit recovered belongings with optional anonymity and automatic sensitive-data redaction"
    >
      <div className="max-w-3xl mx-auto">
        <GlassCard className="p-6 sm:p-8 border-2 border-[#202020] shadow-brutal">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#C7F464] border-2 border-[#202020] flex items-start gap-2.5 text-xs text-[#202020]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Privacy Safeguard:</strong> Never upload full ID numbers or raw personal
                contact numbers publicly. Accidental emails/phone/ID numbers are automatically redacted.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Found Item Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='e.g. Apple MacBook Pro 14" in Felt Sleeve'
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Brand (if visible)</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Apple, Sony, Bellroy"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Color</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g. Space Black"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Public Description *</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe where and in what condition you found the item..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Public Distinguishing Features</label>
                <input
                  type="text"
                  value={distinguishingFeatures}
                  onChange={(e) => setDistinguishingFeatures(e.target.value)}
                  placeholder="Visible case, strap, or sticker clue"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Current Storage Location *</label>
                <input
                  type="text"
                  required
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder="e.g. Library Circulation Desk"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFD6C2] border-2 border-[#202020] text-[#202020]">
              <label className="block text-xs font-bold mb-1.5">
                Private Inspection Notes (Never Shown to Claimants — Used to Verify Owner)
              </label>
              <textarea
                rows={2}
                value={privateInspectionNotes}
                onChange={(e) => setPrivateInspectionNotes(e.target.value)}
                placeholder="Contents inside wallet/bag, lock-screen image, hidden engravings..."
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#202020] text-sm text-[#202020]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Date Found *</label>
                <input
                  type="date"
                  required
                  value={dateFound}
                  onChange={(e) => setDateFound(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Approximate Time</label>
                <input
                  type="text"
                  value={approximateTime}
                  onChange={(e) => setApproximateTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Contact Preference</label>
                <select
                  value={contactPreference}
                  onChange={(e) => setContactPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                >
                  <option value="in-app">In-App Messaging</option>
                  <option value="security-desk">Security Desk Handover Only</option>
                  <option value="email">Verified Email</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Found Location *</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {CAMPUS_PRESET_LOCATIONS.map((loc) => (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => {
                      setLocationName(loc.name);
                      setBuilding(loc.building);
                      setCoords({ lat: loc.lat, lng: loc.lng });
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      locationName === loc.name
                        ? 'bg-[#3155D9] border-[#202020] text-white'
                        : 'bg-[#FFF4E5] dark:bg-[#181512] border-[#E8DCCB] text-[#77716B]'
                    }`}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                <input
                  type="text"
                  required
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Location name"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
                <input
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="Building / Floor"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                />
              </div>
              <p className="text-[11px] text-[#77716B] mb-1 flex items-center gap-1 font-semibold">
                <MapPin className="w-3 h-3 text-[#3155D9]" /> Click map to adjust coordinates
              </p>
              <CampusMap
                interactivePick
                onPick={setCoords}
                center={coords}
                pins={[{ id: 'found-pin', title: locationName, type: 'found', lat: coords.lat, lng: coords.lng }]}
                height="200px"
              />
            </div>

            <div className="border-2 border-dashed border-[#202020] dark:border-[#E8DCCB] bg-[#FFF4E5] dark:bg-[#181512] rounded-2xl p-6 text-center">
              <UploadCloud className="w-7 h-7 text-[#3155D9] mx-auto mb-1.5" />
              <p className="text-xs font-bold">Attach Found Item Photos (optional, max 5)</p>
              <label className="mt-3 inline-block btn-cobalt px-5 py-2 rounded-full text-xs font-bold cursor-pointer">
                {uploading ? 'Uploading...' : 'Select Photos'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </label>
              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mt-4">
                  {images.map((u) => (
                    <div key={u} className="relative h-20 rounded-xl overflow-hidden border-2 border-[#202020]">
                      <img src={u} alt="Found preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((p) => p.filter((x) => x !== u))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-[#202020] text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded accent-[#FF6B35]"
                />
                Submit anonymously (hide my name from public listings)
              </label>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={containsSensitiveIdInfo}
                  onChange={(e) => setContainsSensitiveIdInfo(e.target.checked)}
                  className="rounded accent-[#3155D9]"
                />
                Contains Identity Document / Sensitive Card
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-sunset py-3.5 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? 'Analyzing & Scanning Matches...' : 'Submit Found Report & Run AI Agents'}
            </button>
          </form>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
