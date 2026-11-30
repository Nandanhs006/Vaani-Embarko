import React, { useState } from 'react';
import { Building2, LocateFixed, Sparkles, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { BootstrapState } from '../types';

interface SetupWizardProps {
  onComplete: (state: BootstrapState) => void;
}

export const SetupWizard: React.FC<SetupWizardProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Apartment RWA');
  const [latitude, setLatitude] = useState<number>(12.9784);
  const [longitude, setLongitude] = useState<number>(77.6408);
  const [radiusMeters, setRadiusMeters] = useState<number>(1500);
  const [resolverName, setResolverName] = useState('');
  const [resolverPhone, setResolverPhone] = useState('');
  const [seedSampleData, setSeedSampleData] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setGpsStatus('Detecting GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsStatus('GPS coordinates captured!');
      },
      () => {
        setGpsStatus('Could not access GPS. You can enter coordinates manually.');
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await api.post<BootstrapState>('/bootstrap/setup', {
        name: name.trim(),
        category,
        latitude,
        longitude,
        radius_meters: radiusMeters,
        seed_sample_data: seedSampleData,
        default_resolver_name: resolverName.trim() || null,
        default_resolver_phone: resolverPhone.trim() || null,
      });
      onComplete(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to initialize community. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-blue-600/30">
            V
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Launch Your Community Vaani</h1>
              <Sparkles size={16} className="text-blue-600" />
            </div>
            <p className="text-xs text-slate-500">
              Set up a dedicated voice-first civic grievance desk in 30 seconds.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1">Community Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Greenwood Heights RWA, IIT North Hostel, Ward 14"
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">Community Type</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="Apartment RWA">Apartment Society (RWA)</option>
                <option value="University Campus">University / Campus</option>
                <option value="City Ward">City Municipal Ward</option>
                <option value="Gram Panchayat">Gram Panchayat / Village</option>
                <option value="Tech Park">Tech Park / Industrial</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">Radius (meters)</label>
              <input
                type="number"
                min={200}
                max={25000}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 size={14} className="text-blue-600" />
                Map Center Coordinates
              </span>
              <button
                type="button"
                onClick={detectLocation}
                className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 hover:bg-blue-700 cursor-pointer"
              >
                <LocateFixed size={12} /> Use My GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                placeholder="Latitude"
                className="text-xs p-2 bg-white border border-slate-200 rounded-lg font-mono"
              />
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                placeholder="Longitude"
                className="text-xs p-2 bg-white border border-slate-200 rounded-lg font-mono"
              />
            </div>
            {gpsStatus && <p className="text-[11px] text-blue-700 font-medium">{gpsStatus}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Default Maintenance Desk</label>
              <input
                type="text"
                value={resolverName}
                onChange={(e) => setResolverName(e.target.value)}
                placeholder="e.g. Facility Manager / Ramesh"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Resolver Phone (optional)</label>
              <input
                type="tel"
                value={resolverPhone}
                onChange={(e) => setResolverPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 bg-blue-50/60 border border-blue-100 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={seedSampleData}
              onChange={(e) => setSeedSampleData(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span className="text-xs text-slate-700">
              Preload 6 sample civic issues on the map (great for quick demos)
            </span>
          </label>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
          >
            {isSubmitting ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            Launch Community Grievance Desk
          </button>

          <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck size={12} /> Admin portal default login: <span className="font-mono text-slate-600">admin / admin123</span> (or env-configured)
          </p>
        </form>
      </div>
    </div>
  );
};
export default SetupWizard;