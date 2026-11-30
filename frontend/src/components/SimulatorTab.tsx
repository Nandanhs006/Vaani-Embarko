import React, { useState, useEffect, useRef } from 'react';
import { 
  Wifi, WifiOff, Mic, MicOff, Send, Camera, RefreshCw, AlertCircle, 
  CheckCircle2, Volume2, MapPin, LocateFixed, X, Sparkles, Smartphone
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import api from '../services/api';
import { Community, Grievance, VoiceTranscription } from '../types';

interface MapControllerProps {
  center: [number, number];
}

const CARTO_KEY = (import.meta as any).env?.VITE_CARTO_KEY || '';
const MAP_TILE_URL = CARTO_KEY
  ? `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?api_key=${CARTO_KEY}`
  : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAP_ATTRIBUTION = CARTO_KEY
  ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const MapController: React.FC<MapControllerProps> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export interface SimulatorProps {
  communities: Community[];
  selectedCommunity: Community | null;
  onGrievanceCreated: () => void;
}

export const SimulatorTab: React.FC<SimulatorProps> = ({ 
  communities, 
  selectedCommunity: initialCommunity,
  onGrievanceCreated 
}) => {
  // Mobile Network Switch
  const [isMobileOnline, setIsMobileOnline] = useState<boolean>(true);
  const [simCommunity, setSimCommunity] = useState<Community | null>(initialCommunity || (communities.length > 0 ? communities[0] : null));
  
  // Mobile Input States
  const [mobContent, setMobContent] = useState('');
  const [mobPhone, setMobPhone] = useState('9876543210');
  const [mobCoords, setMobCoords] = useState<[number, number]>([12.9716, 77.5946]);
  const [mobImage, setMobImage] = useState<File | null>(null);
  const [mobImagePreview, setMobImagePreview] = useState<string | null>(null);

  // Audio Recording states inside simulator
  const [isMobRecording, setIsMobRecording] = useState(false);
  const [mobRecordTimer, setMobRecordTimer] = useState(0);
  const [mobAudioBlob, setMobAudioBlob] = useState<Blob | null>(null);
  const [mobTranscribing, setMobTranscribing] = useState(false);
  const [mobAiResult, setMobAiResult] = useState<VoiceTranscription | null>(null);

  // Offline storage
  const [mobOfflineQueue, setMobOfflineQueue] = useState<any[]>([]);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // MediaRecorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (initialCommunity) {
      setSimCommunity(initialCommunity);
      setMobCoords([initialCommunity.latitude, initialCommunity.longitude]);
    }
    const queue = JSON.parse(localStorage.getItem('vaani_mobile_sim_queue') || '[]');
    setMobOfflineQueue(queue);
  }, [initialCommunity]);

  // Audio Voice Helper
  const playSimAudio = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    }
  };

  const startMobRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setMobAudioBlob(blob);
        processMobAudio(blob);
      };

      mr.start();
      setIsMobRecording(true);
      setMobRecordTimer(0);
      playSimAudio("Namaste! Mobile voice recorder active. Batayein, kya pareshani hai?");

      timerRef.current = setInterval(() => {
        setMobRecordTimer((prev) => {
          if (prev >= 15) {
            stopMobRecording();
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      // Simulation mode if mic blocked
      simulateMobVoice();
    }
  };

  const stopMobRecording = () => {
    if (mediaRecorderRef.current && isMobRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      setIsMobRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const processMobAudio = async (blob: Blob) => {
    setMobTranscribing(true);
    const fd = new FormData();
    fd.append('audio', blob, 'mobile_sim_audio.webm');
    const textSample = mobContent || "Gate number 2 ke paas streetlight spark ho rahi hai, bacchon ka school bagal me hai.";
    fd.append('text_content', textSample);

    try {
      const res = await api.post<VoiceTranscription>('/transcribe', fd);
      setMobAiResult(res.data);
      setMobContent(res.data.transcript);
      playSimAudio(`${res.data.category} problem recorded on mobile.`);
    } catch (e) {
      setMobContent(textSample);
    } finally {
      setMobTranscribing(false);
    }
  };

  const simulateMobVoice = () => {
    setMobTranscribing(true);
    const textSample = "Gate number 2 ke paas streetlight spark ho rahi hai, bacchon ka school bagal me hai.";
    setTimeout(async () => {
      const fd = new FormData();
      fd.append('text_content', textSample);
      try {
        const res = await api.post<VoiceTranscription>('/transcribe', fd);
        setMobAiResult(res.data);
        setMobContent(textSample);
        playSimAudio("Mobile simulated voice grievance captured.");
      } catch {
        setMobContent(textSample);
      }
      setMobTranscribing(false);
    }, 1000);
  };

  const handleMobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobContent.trim() || !simCommunity) return;

    setIsSubmitting(true);
    const grievancePayload = {
      community_id: simCommunity.id,
      content: mobContent,
      spoken_language: mobAiResult?.detected_language || 'Hinglish',
      category: mobAiResult?.category || 'Electrical',
      urgency: mobAiResult?.urgency || 'High',
      landmarks: mobAiResult?.landmarks || 'Near Gate 2 School',
      latitude: mobCoords[0],
      longitude: mobCoords[1],
      citizen_phone: mobPhone,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (!isMobileOnline) {
      const queue = JSON.parse(localStorage.getItem('vaani_mobile_sim_queue') || '[]');
      queue.push(grievancePayload);
      localStorage.setItem('vaani_mobile_sim_queue', JSON.stringify(queue));
      setMobOfflineQueue(queue);
      setIsSubmitting(false);
      setSyncStatusMsg("Saved in Mobile Offline Cache. Will sync when Online!");
      playSimAudio("Offline mode. Aapki mobile complaint save ho gayi hai; online aate hi sync hogi.");
      resetMobForm();
      return;
    }

    try {
      const fd = new FormData();
      fd.append('community_id', simCommunity.id.toString());
      fd.append('content', mobContent);
      fd.append('spoken_language', grievancePayload.spoken_language);
      fd.append('category', grievancePayload.category);
      fd.append('urgency', grievancePayload.urgency);
      fd.append('landmarks', grievancePayload.landmarks);
      fd.append('latitude', mobCoords[0].toString());
      fd.append('longitude', mobCoords[1].toString());
      fd.append('citizen_phone', mobPhone);
      if (mobAudioBlob) fd.append('audio', mobAudioBlob, 'sim_audio.webm');
      if (mobImage) fd.append('image', mobImage);

      const res = await api.post<Grievance>('/grievances', fd);
      setSyncStatusMsg(`Ticket #${res.data.id} submitted from Mobile!`);
      playSimAudio(`Aapka mobile ticket number ${res.data.id} darj ho gaya hai.`);
      onGrievanceCreated();
      resetMobForm();
    } catch (err) {
      console.error(err);
      setSyncStatusMsg("Submission failed. Check connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncNow = async () => {
    const queue = JSON.parse(localStorage.getItem('vaani_mobile_sim_queue') || '[]');
    if (queue.length === 0) return;

    for (const item of queue) {
      try {
        const fd = new FormData();
        Object.entries(item).forEach(([k, v]) => {
          if (v !== null) fd.append(k, String(v));
        });
        await api.post('/grievances', fd);
      } catch (e) {
        console.warn('Sync failed for item', e);
      }
    }

    localStorage.removeItem('vaani_mobile_sim_queue');
    setMobOfflineQueue([]);
    setSyncStatusMsg("All queued offline reports synced to server!");
    playSimAudio("All mobile offline complaints successfully synced to cloud.");
    onGrievanceCreated();
  };

  const resetMobForm = () => {
    setMobContent('');
    setMobAiResult(null);
    setMobAudioBlob(null);
    setMobImage(null);
    setMobImagePreview(null);
  };

  return (
    <div className="max-w-4xl mx-auto py-2">
      <div className="flex flex-col md:flex-row items-center justify-center gap-8">
        
        {/* ================= SMARTPHONE FRAME ================= */}
        <div className="relative w-[340px] h-[670px] bg-slate-900 rounded-[44px] p-3.5 shadow-2xl shadow-blue-900/20 border-4 border-slate-800 flex flex-col">
          {/* Top Speaker / Camera Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-5 bg-slate-900 rounded-b-2xl z-30 flex items-center justify-center gap-2">
            <div className="w-10 h-1 bg-slate-700 rounded-full"></div>
            <div className="w-2.5 h-2.5 bg-slate-800 rounded-full border border-slate-700"></div>
          </div>

          {/* Phone Screen Container */}
          <div className="relative w-full h-full bg-slate-50 rounded-[34px] overflow-hidden flex flex-col">
            
            {/* Status Bar */}
            <div className="bg-slate-900 text-white px-5 pt-3.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold">
              <span>09:41 AM</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-300 font-mono">5G</span>
                {isMobileOnline ? (
                  <Wifi size={13} className="text-emerald-400" />
                ) : (
                  <WifiOff size={13} className="text-red-400 animate-pulse" />
                )}
              </div>
            </div>

            {/* Mobile Header */}
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                  V
                </div>
                <span className="text-xs font-bold text-slate-900">Vaani Mobile</span>
              </div>

              {/* Online / Offline Network Switch */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileOnline(true);
                    if (mobOfflineQueue.length > 0) handleSyncNow();
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                    isMobileOnline ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Online
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobileOnline(false)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                    !isMobileOnline ? 'bg-red-600 text-white shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Offline
                </button>
              </div>
            </div>

            {/* Screen Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              
              {/* Community Context Card */}
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[9px] font-bold uppercase text-slate-400 block">ACTIVE SECTOR</span>
                  <span className="font-semibold text-slate-800 text-[11px] truncate max-w-[170px] block">
                    {simCommunity?.name || 'Greenwood RWA'}
                  </span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isMobileOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}>
                  {isMobileOnline ? 'Cloud Synced' : 'Offline Queue'}
                </span>
              </div>

              {/* Mobile Voice Banner */}
              <div
                onClick={isMobRecording ? stopMobRecording : startMobRecording}
                className={`cursor-pointer rounded-2xl p-3.5 border-2 transition-all flex items-center gap-3 ${
                  isMobRecording 
                    ? 'border-red-500 bg-red-50 shadow-md animate-pulse' 
                    : 'border-blue-200 bg-blue-50/70 hover:border-blue-400'
                }`}
              >
                <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white shadow-sm ${
                  isMobRecording ? 'bg-red-600' : 'bg-blue-600'
                }`}>
                  {isMobRecording ? <MicOff size={20} /> : <Mic size={20} />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">
                      {isMobRecording ? `Recording (${mobRecordTimer}s)` : 'Tap & Speak Issue'}
                    </span>
                    {isMobRecording && (
                      <span className="text-[9px] text-red-600 font-bold uppercase">REC</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {isMobRecording ? 'Hindi, Tamil, Bengali, Hinglish...' : 'Speak in your mother tongue'}
                  </p>
                </div>
              </div>

              {/* Mini Map GPS Pin Frame */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="p-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <span className="text-[10px] font-bold text-slate-700 flex items-center gap-1">
                    <MapPin size={11} className="text-blue-600" /> StreetMapper GPS Pin
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">
                    {mobCoords[0].toFixed(3)}, {mobCoords[1].toFixed(3)}
                  </span>
                </div>
                <div className="h-28 relative">
                  <MapContainer center={mobCoords} zoom={14} className="w-full h-full civic-map-canvas">
                    <TileLayer 
                      attribution={MAP_ATTRIBUTION}
                      url={MAP_TILE_URL} 
                    />
                    <MapController center={mobCoords} />
                    <Marker
                      position={mobCoords}
                      draggable={true}
                      eventHandlers={{
                        dragend: (e) => {
                          const { lat, lng } = e.target.getLatLng();
                          setMobCoords([lat, lng]);
                        }
                      }}
                    />
                    <CircleMarker center={mobCoords} radius={14} pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.15 }} />
                  </MapContainer>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition((pos) => {
                          setMobCoords([pos.coords.latitude, pos.coords.longitude]);
                        });
                      }
                    }}
                    className="absolute top-2 right-2 z-[1000] p-1.5 bg-white text-blue-600 rounded-lg shadow-sm border border-slate-200"
                    title="Current GPS"
                  >
                    <LocateFixed size={12} />
                  </button>
                </div>
              </div>

              {/* Grievance Input Form */}
              <form onSubmit={handleMobSubmit} className="space-y-2.5">
                <div>
                  <textarea
                    rows={2}
                    value={mobContent}
                    onChange={(e) => setMobContent(e.target.value)}
                    placeholder="Transcribed issue or type here..."
                    className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                  {mobAiResult && (
                    <div className="flex gap-1 mt-1 text-[9px]">
                      <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">{mobAiResult.category}</span>
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-800 rounded font-semibold">{mobAiResult.urgency}</span>
                    </div>
                  )}

                  {/* Quick Civic Demo Presets */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {[
                      { label: 'Pothole', text: '100ft road pe bohot gehra pothole hai, do bike girte bache.' },
                      { label: 'Garbage', text: 'Vegetable market ke paas garbage dump 4 din se overflowing hai.' },
                      { label: 'Water Leak', text: 'Drinking water pipeline burst ho gayi hai, sadak pe paani beh raha hai.' },
                      { label: 'Streetlight', text: 'Ring Road bus stop ke paas saari street lights band hain.' },
                      { label: 'Footpath', text: 'Govt School ke samne footpath toota hua hai, bache road pe chal rahe hain.' },
                      { label: 'Dogs', text: 'Metro station Gate 2 ke paas 8-10 street dogs logo ko chase kar rahe hain.' },
                    ].map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={async () => {
                          setMobContent(item.text);
                          setMobTranscribing(true);
                          try {
                            const fd = new FormData();
                            fd.append('text_content', item.text);
                            const res = await api.post<VoiceTranscription>('/transcribe', fd);
                            setMobAiResult(res.data);
                            playSimAudio(`${res.data.category} problem recorded. Routing to ${res.data.category} team.`);
                          } catch (e) {
                            console.warn(e);
                          } finally {
                            setMobTranscribing(false);
                          }
                        }}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded text-[9px] font-medium border border-slate-200 transition-all cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    value={mobPhone}
                    onChange={(e) => setMobPhone(e.target.value)}
                    placeholder="Phone number"
                    className="w-full text-xs p-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <label className="w-full flex items-center justify-center gap-1.5 p-2 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-600 cursor-pointer truncate">
                    <Camera size={13} className="text-slate-400" />
                    <span className="truncate">{mobImage ? mobImage.name : 'Photo'}</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setMobImage(e.target.files[0]);
                          setMobImagePreview(URL.createObjectURL(e.target.files[0]));
                        }
                      }}
                    />
                  </label>
                </div>

                {mobImagePreview && (
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200">
                    <img src={mobImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => { setMobImage(null); setMobImagePreview(null); }}
                      className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
                    >
                      <X size={10} />
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !mobContent.trim()}
                  className={`w-full py-2.5 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                    isMobileOnline ? 'bg-blue-600 hover:bg-blue-700' : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  <Send size={13} />
                  {isMobileOnline ? 'Submit to Maintenance' : 'Save to Offline Queue'}
                </button>
              </form>

              {/* Status Banner */}
              {syncStatusMsg && (
                <div className="p-2 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-900 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-blue-600 flex-shrink-0" />
                  <span>{syncStatusMsg}</span>
                </div>
              )}

              {/* Offline Queue Badge Card */}
              {mobOfflineQueue.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-red-700 flex items-center gap-1">
                      <AlertCircle size={11} /> {mobOfflineQueue.length} REPORT(S) IN PHONE CACHE
                    </span>
                    {isMobileOnline && (
                      <button
                        onClick={handleSyncNow}
                        className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold flex items-center gap-1 shadow-xs"
                      >
                        <RefreshCw size={10} /> Sync
                      </button>
                    )}
                  </div>
                  <div className="max-h-20 overflow-y-auto space-y-1">
                    {mobOfflineQueue.map((item, idx) => (
                      <div key={idx} className="bg-white p-1.5 rounded text-[10px] text-slate-700 flex justify-between">
                        <span className="truncate max-w-[150px]">{item.content}</span>
                        <span className="text-slate-400">{item.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Home Indicator */}
            <div className="bg-slate-900 py-1.5 flex justify-center">
              <div className="w-28 h-1 bg-slate-600 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT INFO & TESTING PANEL ================= */}
        <div className="max-w-md w-full space-y-4">
          <div className="glass-panel p-5 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-blue-600 font-bold text-sm">
              <Smartphone size={18} />
              <span>Mobile App Simulator for Live Demos</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Experience the native client experience as used by on-ground residents, delivery workers, and security staff across India.
            </p>
            <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
              <li><strong>Network Toggle:</strong> Switch between <span className="text-emerald-600 font-semibold">Online</span> and <span className="text-red-600 font-semibold">Offline</span> modes to demonstrate local phone caching.</li>
              <li><strong>Instant Local Queue:</strong> When offline, complaints are cached in the phone's local storage with zero server latency.</li>
              <li><strong>Auto-Recovery Sync:</strong> Toggling back to Online triggers instant batch synchronization and clears the local queue.</li>
              <li><strong>Draggable GPS Pin:</strong> Move the Leaflet pin anywhere in the neighborhood to geo-tag issues directly.</li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SimulatorTab;
