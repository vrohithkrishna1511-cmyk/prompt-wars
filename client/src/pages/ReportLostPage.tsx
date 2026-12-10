import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { GlassCard } from '../components/ui/Primitives';
import { CampusMap } from '../components/maps/CampusMap';
import { apiRequest } from '../lib/api';
import { CAMPUS_PRESET_LOCATIONS } from '../lib/utils';
import { ITEM_CATEGORIES } from '../types';
import { useToast } from '../context/ToastContext';

const STEPS = ['Item Identity', 'Details & Private Cue', 'Location & Time', 'Photos & Submit'];

export function ReportLostPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [distinguishingFeatures, setDistinguishingFeatures] = useState('');
  const [privateVerificationDetails, setPrivateVerificationDetails] = useState('');
  const [dateLost, setDateLost] = useState(() => new Date().toISOString().slice(0, 10));
  const [approximateTime, setApproximateTime] = useState('Afternoon (2:00 PM)');
  const [locationName, setLocationName] = useState('Main Science Library');
  const [building, setBuilding] = useState('Level 3 Study Pods');
  const [coords, setCoords] = useState({ lat: 37.4278, lng: -122.1704 });
  const [contactPreference, setContactPreference] = useState('in-app');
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
      addToast({ title: 'Images uploaded', variant: 'success' });
    } catch (err: any) {
      addToast({ title: 'Upload failed', description: err.message, variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const validateStep = () => {
    if (step === 0 && !title.trim()) {
      addToast({ title: 'Item name is required', variant: 'warning' });
      return false;
    }
    if (step === 1 && !description.trim()) {
      addToast({ title: 'Detailed description is required', variant: 'warning' });
      return false;
    }
    if (step === 2 && (!dateLost || !locationName.trim())) {
      addToast({ title: 'Date lost and location name are required', variant: 'warning' });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep()) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ matchesCreated: number; topConfidence: number }>(
        '/api/items/lost',
        {
          method: 'POST',
          body: JSON.stringify({
            title,
            category,
            brand,
            color,
            description,
            distinguishingFeatures,
            privateVerificationDetails,
            dateLost,
            approximateTime,
            location: {
              name: locationName,
              building,
              coordinates: coords,
            },
            contactPreference,
            images,
          }),
        }
      );

      addToast({
        title: 'Lost report submitted & AI workflow triggered!',
        description:
          res.matchesCreated > 0
            ? `Matchmaking Agent discovered ${res.matchesCreated} candidate(s) (top ${res.topConfidence}%).`
            : 'Agents indexed your report and will alert you when a matching found item arrives.',
        variant: 'success',
      });
      navigate('/dashboard/matches');
    } catch (err: any) {
      addToast({ title: 'Submission error', description: err.message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report Lost Item"
      subtitle="Multi-step submission triggers Report, Image, Matchmaking, and Notification agents"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Progress Indicator */}
        <GlassCard className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx < step && setStep(idx)}
                className={`text-left p-3 rounded-xl border-2 transition-all ${
                  idx === step
                    ? 'border-[#202020] bg-[#FF6B35] text-white shadow-brutalSm'
                    : idx < step
                    ? 'border-[#202020] bg-[#C7F464] text-[#202020]'
                    : 'border-[#E8DCCB] dark:border-[#3A322B] bg-[#FFF4E5] dark:bg-[#181512] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                  <span>0{idx + 1}</span>
                  {idx < step && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <p className="text-xs font-bold mt-1 truncate">{label}</p>
              </button>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 sm:p-8 border-2 border-[#202020] shadow-brutal">
          <form onSubmit={handleSubmit} className="space-y-5">
            {step === 0 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. MacBook Pro 14-inch M3 (Space Black)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Brand</label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Apple, Bellroy"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Primary Colour</label>
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="e.g. Space Black"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">Detailed Description *</label>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe case, sleeve, model, and how/where it was last seen..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5">
                    Public Distinguishing Characteristics
                  </label>
                  <input
                    type="text"
                    value={distinguishingFeatures}
                    onChange={(e) => setDistinguishingFeatures(e.target.value)}
                    placeholder="e.g. Charcoal felt sleeve, small scratch on lid corner"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-[#FFD6C2] border-2 border-[#202020] text-[#202020]">
                  <label className="block text-xs font-bold mb-1.5">
                    Private Verification Details (Hidden from Public — Used by Verification Agent)
                  </label>
                  <textarea
                    rows={2}
                    value={privateVerificationDetails}
                    onChange={(e) => setPrivateVerificationDetails(e.target.value)}
                    placeholder="E.g. Lock-screen wallpaper, secret sticker inside sleeve, initials engraved underside..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#202020] text-sm text-[#202020]"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Date Lost *</label>
                    <input
                      type="date"
                      required
                      value={dateLost}
                      onChange={(e) => setDateLost(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Approximate Time</label>
                    <input
                      type="text"
                      value={approximateTime}
                      onChange={(e) => setApproximateTime(e.target.value)}
                      placeholder="e.g. 4:30 PM"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">Quick Campus Preset</label>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMPUS_PRESET_LOCATIONS.map((loc) => (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => {
                          setLocationName(loc.name);
                          setBuilding(loc.building);
                          setCoords({ lat: loc.lat, lng: loc.lng });
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                          locationName === loc.name
                            ? 'bg-[#3155D9] border-[#202020] text-white'
                            : 'bg-[#FFF4E5] dark:bg-[#181512] border-[#E8DCCB] text-[#77716B]'
                        }`}
                      >
                        {loc.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Location Name *</label>
                    <input
                      type="text"
                      required
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5">Building / Floor / Room</label>
                    <input
                      type="text"
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B35]" /> Click map to fine-tune pin (
                    {coords.lat}, {coords.lng})
                  </p>
                  <CampusMap
                    interactivePick
                    onPick={setCoords}
                    center={coords}
                    pins={[
                      {
                        id: 'picked',
                        title: locationName || 'Selected Location',
                        type: 'selected',
                        lat: coords.lat,
                        lng: coords.lng,
                      },
                    ]}
                    height="220px"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFiles(e.dataTransfer.files);
                  }}
                  className="border-2 border-dashed border-[#202020] dark:border-[#E8DCCB] bg-[#FFF4E5] dark:bg-[#181512] hover:border-[#FF6B35] rounded-2xl p-8 text-center transition-colors"
                >
                  <UploadCloud className="w-9 h-9 text-[#FF6B35] mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#202020] dark:text-[#FFF4E5]">
                    Drag &amp; drop item photos here, or click to select
                  </p>
                  <p className="text-xs text-[#77716B] mt-1">
                    Up to 5 images (PNG/JPG/WebP). Used by Image Analysis Agent.
                  </p>
                  <label className="mt-4 inline-block btn-sunset px-5 py-2 rounded-full text-xs font-bold cursor-pointer">
                    {uploading ? 'Uploading...' : 'Choose Images'}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFiles(e.target.files)}
                    />
                  </label>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {images.map((url) => (
                      <div key={url} className="relative rounded-xl overflow-hidden h-24 border-2 border-[#202020]">
                        <img src={url} alt="Uploaded preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-[#202020] text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1.5">Preferred Contact Method</label>
                  <select
                    value={contactPreference}
                    onChange={(e) => setContactPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm"
                  >
                    <option value="in-app">In-App Secure Messaging (Recommended)</option>
                    <option value="email">Verified Email Alert</option>
                    <option value="phone">Phone Notification</option>
                  </select>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E8DCCB] dark:border-[#3A322B]">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="btn-outline-ink px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>

              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => validateStep() && setStep((s) => s + 1)}
                  className="btn-sunset px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-sunset px-6 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? 'Running AI Agents...' : 'Submit & Run AI Matching'}
                </button>
              )}
            </div>
          </form>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
