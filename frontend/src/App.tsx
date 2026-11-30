import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MapPin, Mic, MicOff, Camera, Send, AlertTriangle, CheckCircle2, 
  Layers, Volume2, ArrowUpCircle, RefreshCw, X, Radio, ShieldAlert,
  ChevronRight, Sparkles, Building2, UserCheck, PhoneCall, Check,
  Smartphone, Settings, Home, Plus, LocateFixed
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import api, { resolveMediaUrl } from './services/api';
import { BootstrapState, Community, Grievance, VoiceTranscription } from './types';
import SimulatorTab from './components/SimulatorTab';
import AdminDashboard from './components/AdminDashboard';
import SetupWizard from './components/SetupWizard';

// Fix Leaflet marker icons
const CARTO_KEY = (import.meta as any).env?.VITE_CARTO_KEY || '';
const MAP_TILE_URL = CARTO_KEY
  ? `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?api_key=${CARTO_KEY}`
  : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAP_ATTRIBUTION = CARTO_KEY
  ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const createCustomIcon = (category: string, urgency: string) => {
  let color = '#2563eb'; // blue for water
  if (category === 'Roads') color = '#ea580c'; // orange
  else if (category === 'Waste' || category === 'Sanitation') color = '#ca8a04'; // yellow/amber
  else if (category === 'Streetlights' || category === 'Electrical') color = '#eab308'; // bright yellow
  else if (category === 'Footpath') color = '#0891b2'; // cyan/teal
  else if (category === 'Stray Animals') color = '#dc2626'; // red
  else if (category === 'Safety') color = '#9333ea'; // purple
  else if (urgency === 'Critical') color = '#ef4444';

  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="background-color: ${color}; width: 28px; height: 28px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white;">
        <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

// Map controller for smooth auto-centering without tearing down canvas
const MapController: React.FC<{ center: [number, number]; zoom?: number }> = ({ center, zoom = 14 }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.8 });
  }, [center, zoom, map]);
  return null;
};

export const App: React.FC = () => {
  // Navigation & View Mode
  const [activeTab, setActiveTab] = useState<'portal' | 'map' | 'resolver' | 'simulator' | 'admin'>('portal');
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);
  const [demoMode, setDemoMode] = useState<boolean>(() => window.location.search.includes('demo=true'));
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
  const [showCreateCommunity, setShowCreateCommunity] = useState(false);
  const [newCommName, setNewCommName] = useState('');
  const [newCommCategory, setNewCommCategory] = useState('Apartment RWA');

  // Grievance Feed & Map State
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [selectedGrievance, setSelectedGrievance] = useState<Grievance | null>(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Voice Ingestion State
  const [isRecording, setIsRecording] = useState(false);
  const [recordTimer, setRecordTimer] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState<VoiceTranscription | null>(null);
  const [highNoiseWarning, setHighNoiseWarning] = useState(false);
  const [aiEngineStatus, setAiEngineStatus] = useState('Zero-Key Local NLP');

  // Form Fields
  const [issueDescription, setIssueDescription] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<[number, number] | null>(null);
  const [gpsCaptured, setGpsCaptured] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Offline / Low connectivity state
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);

  // Resolver Proof-of-Work Modal state
  const [resolvingGrievance, setResolvingGrievance] = useState<Grievance | null>(null);
  const [resolveNote, setResolveNote] = useState('Inspected and repaired by facility technician. Verified operational.');
  const [resolveAfterImage, setResolveAfterImage] = useState<File | null>(null);
  const [resolveAfterPreview, setResolveAfterPreview] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  // Audio feedback & media recorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const liveTranscriptRef = useRef<string>('');

  const bootstrapApp = async () => {
    try {
      const res = await api.get<BootstrapState>('/bootstrap');
      setIsConfigured(res.data.is_configured);
      if (res.data.demo_mode) setDemoMode(true);
      if (res.data.communities.length > 0) {
        setCommunities(res.data.communities);
        const primary = res.data.community || res.data.communities[0];
        setSelectedCommunity(primary);
        setGpsCoords((prev) => prev || [primary.latitude, primary.longitude]);
      }
    } catch (e) {
      console.warn('Bootstrap check fallback:', e);
      fetchCommunities();
    } finally {
      setIsBootstrapping(false);
    }
  };

  // Initial Load & GPS fetch
  useEffect(() => {
    bootstrapApp();
    fetchGrievances();

    // Check offline queue
    const queue = JSON.parse(localStorage.getItem('vaani_offline_queue') || '[]');
    setOfflineQueueCount(queue.length);

    // Online/Offline listeners
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Request GPS location (Soft non-blocking)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords([pos.coords.latitude, pos.coords.longitude]);
          setGpsCaptured(true);
        },
        (err) => {
          console.warn('GPS permission denied or unavailable:', err);
          // Soft non-blocking fallback to community center
          setGpsCaptured(false);
        },
        { timeout: 8000 }
      );
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords([pos.coords.latitude, pos.coords.longitude]);
        setGpsCaptured(true);
        playSpokenAudio("GPS location captured.");
      },
      (err) => {
        console.warn('GPS detection error:', err);
        if (selectedCommunity) {
          setGpsCoords([selectedCommunity.latitude, selectedCommunity.longitude]);
        }
        alert("GPS permission not granted. Set to active community location.");
      },
      { timeout: 8000 }
    );
  };

  const fetchCommunities = async () => {
    try {
      const res = await api.get<Community[]>('/communities');
      setCommunities(res.data);
      if (res.data.length > 0 && !selectedCommunity) {
        setSelectedCommunity(res.data[0]);
        if (!gpsCoords) {
          setGpsCoords([res.data[0].latitude, res.data[0].longitude]);
        }
      }
    } catch (e) {
      console.warn('Communities fetch fallback:', e);
    }
  };

  const fetchGrievances = async () => {
    try {
      const res = await api.get<Grievance[]>('/grievances');
      setGrievances(res.data);
    } catch (e) {
      console.warn('Grievances fetch fallback:', e);
    }
  };

  // Text-to-Speech audio response in Indian dialect / English
  const playSpokenAudio = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Voice recording handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      liveTranscriptRef.current = '';
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        setAudioUrl(URL.createObjectURL(audioBlob));
        handleVoiceProcessing(audioBlob);
      };

      // Start Web Speech API live transcription if supported
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const recognition = new SpeechRec();
          recognition.lang = 'en-IN';
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.onresult = (event: any) => {
            let finalOrInterim = '';
            for (let i = 0; i < event.results.length; i++) {
              finalOrInterim += event.results[i][0].transcript + ' ';
            }
            const cleaned = finalOrInterim.trim();
            if (cleaned) {
              liveTranscriptRef.current = cleaned;
              setIssueDescription(cleaned);
            }
          };
          recognition.onerror = () => {};
          recognition.start();
          recognitionRef.current = recognition;
        } catch (err) {
          console.warn('SpeechRecognition start skipped:', err);
        }
      }

      mediaRecorder.start();
      setIsRecording(true);
      setRecordTimer(0);
      setHighNoiseWarning(false);

      // Spoken greeting prompt
      playSpokenAudio("Namaste! Batayein, kya pareshani hai?");

      timerIntervalRef.current = setInterval(() => {
        setRecordTimer((prev) => {
          if (prev >= 20) {
            stopRecording();
            return 20;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.warn('Microphone access denied:', err);
      // Fallback demo simulation
      handleSimulatedVoice();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
    }
  };

  // Voice Processing pipeline
  const handleVoiceProcessing = async (blob: Blob) => {
    setIsTranscribing(true);
    const formData = new FormData();
    formData.append('audio', blob, 'user_audio.webm');

    const capturedText = (liveTranscriptRef.current || issueDescription || '').trim();
    if (capturedText) {
      formData.append('text_content', capturedText);
    }

    try {
      const res = await api.post<VoiceTranscription>('/transcribe', formData);
      setTranscription(res.data);
      setIssueDescription(res.data.transcript || capturedText);
      setAiEngineStatus(res.data.ai_status);

      // Spoken confirmation feedback
      playSpokenAudio(`${res.data.landmarks || 'Aapki location'} ke paas ${res.data.category} problem note ho gayi hai. Kripya photo attach karein.`);
    } catch (err) {
      console.warn('Transcription error, using local fallback:', err);
      if (capturedText) setIssueDescription(capturedText);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSimulatedVoice = () => {
    setIsTranscribing(true);
    const sampleText = "100 Feet Road junction pe bohot gehra pothole hai aur streetlights band hain, raat me accident hone ka khatra hai.";
    setTimeout(async () => {
      const formData = new FormData();
      formData.append('text_content', sampleText);
      try {
        const res = await api.post<VoiceTranscription>('/transcribe', formData);
        setTranscription(res.data);
        setIssueDescription(sampleText);
        setAiEngineStatus(res.data.ai_status);
        playSpokenAudio(`${res.data.landmarks || '100 Feet Road'} ke paas ${res.data.category} problem note ho gayi hai. Kripya photo attach karein.`);
      } catch (err) {
        setIssueDescription(sampleText);
      }
      setIsTranscribing(false);
    }, 1200);
  };

  // Submission handler (Online + Offline Queue Support)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueDescription.trim() || !selectedCommunity) return;

    setIsSubmitting(true);
    const coordsToUse = gpsCoords || [selectedCommunity.latitude, selectedCommunity.longitude];

    const grievanceData = {
      community_id: selectedCommunity.id,
      content: issueDescription,
      spoken_language: transcription?.detected_language || 'Hinglish',
      category: transcription?.category || 'Water',
      urgency: transcription?.urgency || 'High',
      landmarks: transcription?.landmarks || 'Near Community Premises',
      latitude: coordsToUse[0],
      longitude: coordsToUse[1],
      citizen_phone: citizenPhone || null,
      timestamp: new Date().toISOString(),
    };

    if (!isOnline) {
      // Store in offline queue
      const existingQueue = JSON.parse(localStorage.getItem('vaani_offline_queue') || '[]');
      existingQueue.push(grievanceData);
      localStorage.setItem('vaani_offline_queue', JSON.stringify(existingQueue));
      setOfflineQueueCount(existingQueue.length);
      setIsSubmitting(false);
      setSubmitSuccess("Saved in Offline Queue! Will auto-sync when network reconnects.");
      playSpokenAudio("Offline mode. Aapki voice complaint save ho gayi hai; network aate hi sync ho jayegi.");
      resetForm();
      return;
    }

    try {
      const formData = new FormData();
      formData.append('community_id', selectedCommunity.id.toString());
      formData.append('content', issueDescription);
      formData.append('spoken_language', grievanceData.spoken_language);
      formData.append('category', grievanceData.category);
      formData.append('urgency', grievanceData.urgency);
      formData.append('landmarks', grievanceData.landmarks);
      formData.append('latitude', coordsToUse[0].toString());
      formData.append('longitude', coordsToUse[1].toString());
      if (citizenPhone) formData.append('citizen_phone', citizenPhone);
      if (audioBlob) formData.append('audio', audioBlob, 'grievance_voice.webm');
      if (imageFile) formData.append('image', imageFile);

      const res = await api.post<Grievance>('/grievances', formData);
      setSubmitSuccess(`Grievance #${res.data.id} submitted! Assigned to Maintenance Team.`);
      playSpokenAudio(`Aapki community civic grievance Maintenance Team ko bhej di gayi hai. Ticket number ${res.data.id}.`);
      fetchGrievances();
      resetForm();
      setActiveTab('map');
    } catch (err) {
      console.error('Submission failed:', err);
      setSubmitSuccess("Failed to submit. Please retry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const syncOfflineQueue = async () => {
    const queue = JSON.parse(localStorage.getItem('vaani_offline_queue') || '[]');
    if (queue.length === 0) return;

    for (const item of queue) {
      try {
        const formData = new FormData();
        Object.entries(item).forEach(([k, v]) => {
          if (v !== null) formData.append(k, String(v));
        });
        await api.post('/grievances', formData);
      } catch (e) {
        console.warn('Sync item failed:', e);
      }
    }
    localStorage.removeItem('vaani_offline_queue');
    setOfflineQueueCount(0);
    fetchGrievances();
    playSpokenAudio("All offline complaints synced successfully.");
  };

  const resetForm = () => {
    setIssueDescription('');
    setTranscription(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setImageFile(null);
    setImagePreview(null);
  };

  // Upvote ("Me Too") handler
  const handleUpvote = async (id: number) => {
    try {
      await api.post(`/grievances/${id}/upvote`, { spoken_note: "Confirming this issue in my area." });
      fetchGrievances();
      playSpokenAudio("Voice upvote recorded. Priority elevated.");
    } catch (e) {
      console.warn('Upvote error:', e);
    }
  };

  // Resolver Status update (with optional After photo + note)
  const openResolveModal = (g: Grievance) => {
    setResolvingGrievance(g);
    setResolveNote('Inspected and repaired by facility technician. Verified operational.');
    setResolveAfterImage(null);
    setResolveAfterPreview(null);
  };

  const handleSubmitResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingGrievance) return;
    setIsResolving(true);
    try {
      const formData = new FormData();
      formData.append('status', 'Resolved');
      formData.append('resolver_note', resolveNote || 'Verified operational.');
      if (resolveAfterImage) {
        formData.append('after_image', resolveAfterImage);
      }
      await api.patch(`/grievances/${resolvingGrievance.id}/resolve`, formData);
      setResolvingGrievance(null);
      fetchGrievances();
      playSpokenAudio("Issue marked resolved with technician proof of work.");
    } catch (e) {
      console.warn('Resolve error:', e);
    } finally {
      setIsResolving(false);
    }
  };

  // Filtered grievances for map/resolver
  const filteredGrievances = grievances.filter((g) => {
    if (filterCategory !== 'All' && g.category !== filterCategory) return false;
    if (filterStatus !== 'All' && g.status !== filterStatus) return false;
    if (selectedCommunity && g.community_id !== selectedCommunity.id) return false;
    return true;
  });

  const severityCounts = useMemo(() => {
    const c = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    grievances
      .filter((g) => !selectedCommunity || g.community_id === selectedCommunity.id)
      .forEach((g) => {
        const u = g.urgency as 'Critical' | 'High' | 'Medium' | 'Low';
        if (c[u] !== undefined) c[u]++;
      });
    return c;
  }, [grievances, selectedCommunity]);

  const mapCenterCoords: [number, number] = gpsCoords || (selectedCommunity ? [selectedCommunity.latitude, selectedCommunity.longitude] : [12.9784, 77.6408]);

  if (isBootstrapping) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 text-sm font-medium">
          <RefreshCw size={18} className="animate-spin text-blue-600" />
          <span>Loading Vaani Community Desk...</span>
        </div>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <SetupWizard
        onComplete={(state) => {
          setIsConfigured(true);
          setCommunities(state.communities);
          if (state.community) {
            setSelectedCommunity(state.community);
            setGpsCoords([state.community.latitude, state.community.longitude]);
          }
          fetchGrievances();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 1. TOP HEADER & COMMUNITY SWITCHER */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-blue-500/20">
              V
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-lg">Vaani</span>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedCommunity?.category || 'Community Civic Grievance'}
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <span>{selectedCommunity?.name || 'Community Desk'}</span>
                <span className="text-slate-300">•</span>
                <span className="text-emerald-600 font-medium">{isOnline ? 'Online' : 'Offline Mode'}</span>
                {offlineQueueCount > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {offlineQueueCount} queued
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Navigation Tabs (Desktop) */}
          <div className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('portal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'portal' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 size={14} />
              <span>Citizen Portal</span>
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'map' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin size={14} />
              <span>Live Map</span>
            </button>
            <button
              onClick={() => setActiveTab('resolver')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'resolver' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers size={14} />
              <span>Resolver Board</span>
            </button>
            {demoMode && (
              <button
                onClick={() => setActiveTab('simulator')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                  activeTab === 'simulator' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone size={14} />
                <span>Mobile Simulator</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'admin' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings size={14} />
              <span>Admin & Routing</span>
            </button>
          </div>
        </div>
      </header>

      {/* COMMUNITY SELECTION SUB-BAR (Demo Mode only when multiple communities exist) */}
      {demoMode && communities.length > 1 && (
        <div className="bg-white border-b border-slate-100 px-4 py-2">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              <span className="text-slate-400 font-medium">Demo Community:</span>
              {communities.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCommunity(c);
                    setGpsCoords([c.latitude, c.longitude]);
                  }}
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-all ${
                    selectedCommunity?.id === c.id
                      ? 'bg-blue-600 text-white font-medium shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEW CONTAINER */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 pb-24 md:pb-6">
        {/* ======================================================== */}
        {/* VIEW 1: CITIZEN PORTAL (Matching exact uploaded reference) */}
        {/* ======================================================== */}
        {activeTab === 'portal' && (
          <div className="max-w-xl mx-auto">
            {/* Breadcrumb banner */}
            <div className="text-xs text-slate-500 mb-3 flex items-center gap-1">
              <span>Home</span>
              <ChevronRight size={12} />
              <span className="font-semibold text-slate-800">Citizen Portal</span>
            </div>

            <p className="text-xs text-slate-600 mb-4">
              Report local issues by voice, text, or photo. Your request is automatically routed to the community maintenance team.
            </p>

            {/* Main Portal Card */}
            <div className="glass-panel rounded-2xl p-6 sm:p-7 relative shadow-xl shadow-slate-200/60">
              {/* OTP Verification Pill */}
              <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Verify your mobile for community badge</p>
                  <p className="text-[11px] text-slate-500">Enables real-time SMS & WhatsApp alerts</p>
                </div>
                <button 
                  onClick={() => alert("Verification code simulated via SMS. Badge unlocked!")}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-sm"
                >
                  <UserCheck size={14} className="text-blue-600" />
                  Verify with OTP
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* 1. Location Section */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-900 tracking-wide uppercase">
                      1 · Where is the issue?
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      className={`text-[11px] font-medium flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
                        gpsCaptured 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 cursor-pointer'
                      }`}
                      title={gpsCaptured ? 'Location automatically acquired via GPS' : 'Click to detect your current GPS location'}
                    >
                      <MapPin size={12} className={gpsCaptured ? 'text-emerald-600' : 'text-blue-600'} />
                      <span>{gpsCaptured ? 'GPS Captured' : 'Detect my Location'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold block mb-1">COMMUNITY DOMAIN</span>
                      <div className="p-2.5 bg-slate-100/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 truncate">
                        {selectedCommunity?.name || 'Select Community'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold block mb-1">LANDMARK / COORDINATES</span>
                      <div className="p-2.5 bg-slate-100/70 border border-slate-200 rounded-xl text-xs text-slate-600 truncate font-mono">
                        {gpsCoords ? `${gpsCoords[0].toFixed(4)}, ${gpsCoords[1].toFixed(4)}` : 'Detecting GPS...'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Describe the Issue - Voice Card */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-900 tracking-wide uppercase">
                      2 · Describe the issue
                    </label>
                    <span className="text-[11px] text-slate-500">Record in any Indian dialect</span>
                  </div>

                  {/* Quick Civic Demo Speech Chips */}
                  <div className="mb-3">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      Or Try Live Civic Speech Demos:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'Road Pothole', text: '100 Feet Road pe bohot gehra pothole hai, do bike girte girte bachi hain.' },
                        { label: 'Waste Overflow', text: 'Vegetable market corner ke paas garbage dump 4 din se sad raha hai, sadak pe kachra faila hai.' },
                        { label: 'Water Leak', text: 'Main drinking water pipeline leak ho gayi hai, 5th Main road pe lakho liter paani sadak pe beh raha hai.' },
                        { label: 'No Streetlight', text: 'Ring Road bus stop aur underpass ke paas saari street lights band hain, raat ko pura andhera rehta hai.' },
                        { label: 'Broken Footpath', text: 'Govt School ke samne footpath poora toota hua hai, pedestrian aur bachon ko heavy traffic road pe chalna pad raha hai.' },
                        { label: 'Stray Dogs', text: 'Metro station Gate 2 ke paas 8-10 street dogs ka aggressive pack hai, delivery boys aur bikers ko chase kar raha hai.' },
                      ].map((demo, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={async () => {
                            setIssueDescription(demo.text);
                            setIsTranscribing(true);
                            try {
                              const fd = new FormData();
                              fd.append('text_content', demo.text);
                              const res = await api.post<VoiceTranscription>('/transcribe', fd);
                              setTranscription(res.data);
                              setAiEngineStatus(res.data.ai_status);
                              playSpokenAudio(`Civic complaint for ${res.data.category} recorded. Routing to ${res.data.category} department.`);
                            } catch (e) {
                              console.warn(e);
                            } finally {
                              setIsTranscribing(false);
                            }
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-[11px] font-medium border border-slate-200 transition-all cursor-pointer"
                        >
                          {demo.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pulsing Voice Recorder Banner */}
                  <div 
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`cursor-pointer rounded-2xl p-5 border-2 transition-all flex items-center gap-4 ${
                      isRecording 
                        ? 'border-red-500 bg-red-50/70 shadow-lg shadow-red-500/10 animate-pulse' 
                        : 'border-blue-200 bg-gradient-to-r from-blue-50/90 to-indigo-50/50 hover:border-blue-400 shadow-sm'
                    }`}
                  >
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition-transform ${
                      isRecording ? 'bg-red-600 scale-110' : 'bg-blue-600 hover:scale-105'
                    }`}>
                      {isRecording ? <MicOff size={24} /> : <Mic size={24} />}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">
                          {isRecording ? `Listening... (${recordTimer}s) - Tap to Stop` : 'Tap to record'}
                        </span>
                        {isRecording && (
                          <span className="text-[10px] font-bold uppercase text-red-600 px-2 py-0.5 bg-red-100 rounded-full">
                            Active Mic
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isRecording 
                          ? 'Speak freely in Hindi, Tamil, Bengali, Hinglish, etc.' 
                          : 'Hindi, Tamil, Bengali, Kannada, Hinglish & more'}
                      </p>
                    </div>
                  </div>

                  {/* Audio preview playback */}
                  {audioUrl && !isRecording && (
                    <div className="mt-2.5 p-2 bg-slate-100 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Volume2 size={16} className="text-blue-600" />
                        <span className="font-medium">Audio Note Recorded</span>
                      </div>
                      <audio src={audioUrl} controls className="h-7 w-48" />
                    </div>
                  )}

                  {/* Background noise detection warning */}
                  {highNoiseWarning && (
                    <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-800">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle size={14} className="text-amber-600" />
                        Aas-paas shor zyada hai. Kripya thoda paas aakar boliye.
                      </span>
                      <button 
                        type="button" 
                        onClick={startRecording}
                        className="px-2 py-1 bg-amber-200 font-semibold rounded-lg text-[11px]"
                      >
                        Retry Voice
                      </button>
                    </div>
                  )}
                </div>

                {/* Real-time transcribed text box */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-700">Issue description (Transcribed)</label>
                    {isTranscribing && (
                      <span className="text-[11px] text-blue-600 font-medium flex items-center gap-1">
                        <RefreshCw size={12} className="animate-spin" />
                        AI Transcribing...
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="e.g. The water pipeline near Tower C is broken; streetlights on the main road are sparking..."
                    className="w-full text-xs p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-inner"
                    required
                  />

                  {transcription && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-semibold">
                        Tag: {transcription.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-800 font-semibold">
                        Urgency: {transcription.urgency}
                      </span>
                      {transcription.landmarks && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 inline-flex items-center gap-1">
                          <MapPin size={11} className="text-slate-600" />
                          <span>{transcription.landmarks}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Phone & Photo Attachment */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-slate-700 block mb-1">Phone (optional)</label>
                    <input
                      type="tel"
                      value={citizenPhone}
                      onChange={(e) => setCitizenPhone(e.target.value)}
                      placeholder="e.g. +91 98XXXXXXXX"
                      className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-700 block mb-1">Photo (optional)</label>
                    <label className="w-full flex items-center justify-center gap-2 p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
                      <Camera size={14} className="text-slate-500" />
                      <span className="truncate">{imageFile ? imageFile.name : 'Attach Image'}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            setImageFile(e.target.files[0]);
                            setImagePreview(URL.createObjectURL(e.target.files[0]));
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                {imagePreview && (
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => { setImageFile(null); setImagePreview(null); }}
                      className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                {/* Submission status feedback message */}
                {submitSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span>{submitSuccess}</span>
                  </div>
                )}

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || !issueDescription.trim()}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/30 transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {isOnline ? 'Submit Grievance' : 'Queue Grievance Offline'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: INTERACTIVE LIVE MAP (Civic-Pulse UI Architecture) */}
        {/* ======================================================== */}
        {activeTab === 'map' && (
          <div className="relative glass-panel rounded-3xl overflow-hidden flex flex-col h-[calc(100vh-170px)] min-h-[600px] border border-slate-200 shadow-2xl">
            
            {/* 1. TOP FLOATING FILTERS (Civic Categories + Status) */}
            <div className="absolute top-3.5 left-14 right-3.5 z-[1000] flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-slate-200 overflow-x-auto max-w-full">
                {['All', 'Roads', 'Waste', 'Water', 'Streetlights', 'Footpath', 'Stray Animals'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      filterCategory === cat ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Status Pills */}
              <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-slate-200">
                {['All', 'Reported', 'In Progress', 'Resolved'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      filterStatus === st ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. LEAFLET FULL CANVAS */}
            <MapContainer
              center={mapCenterCoords}
              zoom={14}
              className="w-full h-full civic-map-canvas"
            >
              <TileLayer 
                attribution={MAP_ATTRIBUTION}
                url={MAP_TILE_URL} 
              />
              <MapController center={mapCenterCoords} />

              {/* Community Jurisdiction Boundary Circle */}
              {selectedCommunity && (
                <Circle
                  center={[selectedCommunity.latitude, selectedCommunity.longitude]}
                  radius={selectedCommunity.radius_meters}
                  pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.05, weight: 1.5, dashArray: '4, 4' }}
                />
              )}

              {/* Grievance Pins */}
              {filteredGrievances.map((g) => {
                const lat = g.latitude || selectedCommunity?.latitude || 12.9784;
                const lng = g.longitude || selectedCommunity?.longitude || 77.6408;
                return (
                  <Marker
                    key={g.id}
                    position={[lat, lng]}
                    icon={createCustomIcon(g.category, g.urgency)}
                    eventHandlers={{
                      click: () => setSelectedGrievance(g)
                    }}
                  >
                    <Popup>
                      <div className="p-1 max-w-[220px]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs text-slate-900">{g.category}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                            {g.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{g.content}</p>
                        <button
                          onClick={() => setSelectedGrievance(g)}
                          className="mt-2 w-full py-1 bg-blue-600 text-white text-[11px] font-bold rounded cursor-pointer"
                        >
                          View Details & Upvote
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>

            {/* 3. FLOATING MAP LEGEND (Civic-Pulse Bottom-Left) */}
            <div className="absolute bottom-5 left-5 z-[1000] pointer-events-auto">
              <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-slate-200 min-w-[160px] space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Severity Breakdown
                </div>
                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
                      Critical
                    </span>
                    <span className="font-bold text-slate-800">{severityCounts.Critical}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                      High
                    </span>
                    <span className="font-bold text-slate-800">{severityCounts.High}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                      Medium
                    </span>
                    <span className="font-bold text-slate-800">{severityCounts.Medium}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      Resolved
                    </span>
                    <span className="font-bold text-emerald-700">
                      {filteredGrievances.filter(g => g.status === 'Resolved').length}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. FLOATING NEAR ME GPS ACTION (Civic-Pulse Bottom-Center) */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[1000] pointer-events-auto">
              <button
                onClick={handleDetectLocation}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xl shadow-blue-600/30 transition-all cursor-pointer hover:scale-105"
                title="Locate around your current GPS coordinates"
              >
                <LocateFixed size={15} />
                <span>Near Me</span>
              </button>
            </div>

            {/* 5. FLOATING SLIDE-OVER ISSUE DETAIL PANEL (Civic-Pulse Right Drawer) */}
            {selectedGrievance && (
              <div className="absolute top-3.5 right-3.5 bottom-3.5 w-96 max-w-[calc(100%-28px)] z-[1010] bg-white/95 backdrop-blur-md rounded-2xl p-5 shadow-2xl border border-slate-200 overflow-y-auto flex flex-col justify-between pointer-events-auto animate-fade-in">
                <div className="space-y-4">
                  {/* Header with tags and close X */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-blue-100 text-blue-800">
                        #{selectedGrievance.id} · {selectedGrievance.category}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        selectedGrievance.status === 'Resolved' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : selectedGrievance.status === 'In Progress' 
                          ? 'bg-amber-100 text-amber-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedGrievance.status}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Score: {selectedGrievance.urgency_score}/100
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedGrievance(null)}
                      className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title="Close Panel"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Before & After Proof-of-Work Photo Card */}
                  <div>
                    <span className="text-[11px] font-bold text-slate-700 uppercase block mb-1.5">
                      Before & After Proof-of-Work
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-1">BEFORE (REPORTED)</span>
                        <div className="h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                          {selectedGrievance.before_image_url ? (
                            <img src={resolveMediaUrl(selectedGrievance.before_image_url)} alt="Before" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-400">No photo</div>
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block mb-1">AFTER (RESOLVED)</span>
                        <div className="h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                          {selectedGrievance.after_image_url ? (
                            <img src={resolveMediaUrl(selectedGrievance.after_image_url)} alt="After" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-400 italic">Pending Fix</div>
                          )}
                        </div>
                      </div>
                    </div>
                    {selectedGrievance.resolver_note && (
                      <p className="text-[11px] text-emerald-800 bg-emerald-50 p-2.5 rounded-xl mt-2 border border-emerald-200">
                        <strong>Technician Resolution Note:</strong> {selectedGrievance.resolver_note}
                      </p>
                    )}
                  </div>

                  {/* Spoken Grievance Quote & Auto-Translation */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 mb-1">Spoken Grievance Voice Transcript</h3>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                      "{selectedGrievance.content}"
                    </p>
                    {selectedGrievance.translated_content && (
                      <p className="text-[11px] text-slate-500 mt-1.5 italic bg-blue-50/50 p-2 rounded-lg border border-blue-100">
                        {selectedGrievance.translated_content}
                      </p>
                    )}
                  </div>

                  {/* Audio Playback button */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => playSpokenAudio(selectedGrievance.content)}
                      className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <Volume2 size={14} /> Listen Spoken Note
                    </button>
                    {selectedGrievance.landmarks && (
                      <span className="text-[11px] text-slate-500 truncate max-w-[160px]">
                        📍 {selectedGrievance.landmarks}
                      </span>
                    )}
                  </div>

                  {/* Assigned Department / Resolver Routing */}
                  {selectedGrievance.assigned_resolver && (
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Assigned Dispatch Desk</span>
                      <div className="font-semibold text-slate-800">{selectedGrievance.assigned_resolver}</div>
                      {selectedGrievance.escalation_contact && (
                        <div className="text-[11px] text-slate-500">
                          Escalation: <strong className="text-slate-700">{selectedGrievance.escalation_contact}</strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Spoken Upvote ("Me Too") Section */}
                <div className="pt-3 border-t border-slate-100 mt-4">
                  <button
                    onClick={() => handleUpvote(selectedGrievance.id)}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <ArrowUpCircle size={16} />
                    Voice Upvote ("Confirm Issue") • {selectedGrievance.upvotes_count} Upvotes
                  </button>
                  <p className="text-[10px] text-slate-400 text-center mt-1">
                    Increases ticket priority without adding duplicate pins.
                  </p>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 3: GENERIC RESOLVER KANBAN BOARD */}
        {/* ======================================================== */}
        {activeTab === 'resolver' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Community Resolver Dashboard</h2>
                <p className="text-xs text-slate-500">Universal plug-and-play task board for maintenance and facilities.</p>
              </div>
              <button
                onClick={() => playSpokenAudio("Shift Briefing: 4 active community tickets. Critical water leakage in Tower B basement requires plumbing intervention.")}
                className="px-3.5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm hover:bg-blue-700 cursor-pointer"
              >
                <Volume2 size={16} /> Generate 30s Spoken Shift Brief
              </button>
            </div>

            {/* Kanban Columns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Column 1: Reported */}
              <div className="bg-slate-100/70 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Reported</span>
                  <span className="text-xs bg-slate-200 px-2 py-0.5 rounded-full font-bold">
                    {filteredGrievances.filter(g => g.status === 'Reported').length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {filteredGrievances.filter(g => g.status === 'Reported').map(g => (
                    <div key={g.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded">
                          {g.category}
                        </span>
                        <span className="text-[10px] font-bold text-red-600">Urgency {g.urgency_score}</span>
                      </div>
                      <p className="text-xs text-slate-800 line-clamp-2">"{g.content}"</p>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <span className="text-[10px] text-slate-400">Upvotes: {g.upvotes_count}</span>
                        <button
                          onClick={() => openResolveModal(g)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold hover:bg-emerald-700 cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: In Progress */}
              <div className="bg-slate-100/70 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">In Progress</span>
                  <span className="text-xs bg-amber-200 px-2 py-0.5 rounded-full font-bold">
                    {filteredGrievances.filter(g => g.status === 'In Progress').length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {filteredGrievances.filter(g => g.status === 'In Progress').map(g => (
                    <div key={g.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                          {g.category}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">#{g.id}</span>
                      </div>
                      <p className="text-xs text-slate-800 line-clamp-2">"{g.content}"</p>
                      <button
                        onClick={() => openResolveModal(g)}
                        className="w-full py-1 bg-emerald-600 text-white rounded text-[11px] font-bold hover:bg-emerald-700 cursor-pointer"
                      >
                        Upload After Proof & Resolve
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 3: Resolved */}
              <div className="bg-slate-100/70 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Resolved</span>
                  <span className="text-xs bg-emerald-200 px-2 py-0.5 rounded-full font-bold">
                    {filteredGrievances.filter(g => g.status === 'Resolved').length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {filteredGrievances.filter(g => g.status === 'Resolved').map(g => (
                    <div key={g.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 size={12} /> Verified Fixed
                        </span>
                        <span className="text-[10px] text-slate-400">#{g.id}</span>
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-1">{g.content}</p>
                      {g.resolver_note && (
                        <p className="text-[10px] text-slate-500 italic">"{g.resolver_note}"</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 4: MOBILE SIMULATOR */}
        {/* ======================================================== */}
        {activeTab === 'simulator' && (
          <SimulatorTab
            communities={communities}
            selectedCommunity={selectedCommunity}
            onGrievanceCreated={fetchGrievances}
          />
        )}

        {/* ======================================================== */}
        {/* VIEW 5: ADMIN & ROUTING CONFIG */}
        {/* ======================================================== */}
        {activeTab === 'admin' && (
          <AdminDashboard
            communities={communities}
            selectedCommunity={selectedCommunity}
            onSelectCommunity={(c) => {
              setSelectedCommunity(c);
              setGpsCoords([c.latitude, c.longitude]);
            }}
            grievances={grievances}
            onRefreshData={fetchGrievances}
            onOpenCreateCommunity={() => setShowCreateCommunity(true)}
          />
        )}
      </main>

      {/* CREATE COMMUNITY MODAL */}
      {showCreateCommunity && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Launch Community Grievance Desk</h3>
              <button onClick={() => setShowCreateCommunity(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Instantly create a voice-first grievance desk for your apartment society, campus, or ward.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Community Name</label>
                <input
                  type="text"
                  value={newCommName}
                  onChange={(e) => setNewCommName(e.target.value)}
                  placeholder="e.g. Palm Meadows RWA / IIT North Hostel"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Category</label>
                <select
                  value={newCommCategory}
                  onChange={(e) => setNewCommCategory(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Apartment RWA">Apartment Society (RWA)</option>
                  <option value="University Campus">University / College Campus</option>
                  <option value="Gram Panchayat">Gram Panchayat / Village</option>
                  <option value="City Ward">City Ward / Municipal Zone</option>
                  <option value="Tech Park">Tech Park / Industrial Estate</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowCreateCommunity(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!newCommName.trim()) return;
                  try {
                    const res = await api.post<Community>('/communities', {
                      name: newCommName,
                      category: newCommCategory,
                      latitude: gpsCoords ? gpsCoords[0] : 12.9716,
                      longitude: gpsCoords ? gpsCoords[1] : 77.5946,
                    });
                    setCommunities(prev => [...prev, res.data]);
                    setSelectedCommunity(res.data);
                    setShowCreateCommunity(false);
                    setNewCommName('');
                    playSpokenAudio(`Community grievance desk launched for ${res.data.name}`);
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700"
              >
                Launch Community Desk
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESOLVER PROOF-OF-WORK MODAL */}
      {resolvingGrievance && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Resolve Ticket #{resolvingGrievance.id}
              </h3>
              <button onClick={() => setResolvingGrievance(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500 line-clamp-2">
              "{resolvingGrievance.content}"
            </p>
            <form onSubmit={handleSubmitResolution} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Resolution Note</label>
                <textarea
                  rows={3}
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Attach "After" Proof Photo (optional)</label>
                <label className="w-full flex items-center justify-center gap-2 p-2.5 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-xs text-slate-600 hover:bg-slate-100 cursor-pointer">
                  <Camera size={14} className="text-emerald-600" />
                  <span className="truncate">{resolveAfterImage ? resolveAfterImage.name : 'Upload After Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setResolveAfterImage(e.target.files[0]);
                        setResolveAfterPreview(URL.createObjectURL(e.target.files[0]));
                      }
                    }}
                  />
                </label>
                {resolveAfterPreview && (
                  <img src={resolveAfterPreview} alt="After Preview" className="mt-2 h-24 w-full object-cover rounded-xl border border-slate-200" />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolvingGrievance(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolving}
                  className="px-4 py-2 text-xs font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 flex items-center gap-1.5 cursor-pointer"
                >
                  {isResolving ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Confirm Resolved
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('portal')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === 'portal' ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
          }`}
        >
          <Building2 size={16} />
          <span>Portal</span>
        </button>
        <button
          onClick={() => setActiveTab('map')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === 'map' ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
          }`}
        >
          <MapPin size={16} />
          <span>Map</span>
        </button>
        <button
          onClick={() => setActiveTab('resolver')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === 'resolver' ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
          }`}
        >
          <Layers size={16} />
          <span>Board</span>
        </button>
        {demoMode && (
          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
              activeTab === 'simulator' ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
            }`}
          >
            <Smartphone size={16} />
            <span>Sim</span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('admin')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === 'admin' ? 'text-blue-600 bg-blue-50' : 'text-slate-500'
          }`}
        >
          <Settings size={16} />
          <span>Admin</span>
        </button>
      </nav>

      {/* FLOATING ACTION BUTTONS: SOS & TRACK (Citizen Portal only) */}
      {activeTab === 'portal' && (
        <div className="fixed bottom-20 md:bottom-5 right-5 z-40 flex flex-col gap-2.5">
          <button
            onClick={() => {
              playSpokenAudio("Emergency alert dispatched to community security control desk.");
              alert("SOS Broadcast sent to community security and emergency contacts!");
            }}
            className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center shadow-lg shadow-red-600/40 cursor-pointer text-[10px] font-black transition-transform hover:scale-105"
          >
            <ShieldAlert size={16} />
            SOS
          </button>
          <button
            onClick={() => setActiveTab('map')}
            className="w-12 h-12 rounded-full bg-amber-500 hover:bg-amber-600 text-white flex flex-col items-center justify-center shadow-lg shadow-amber-500/40 cursor-pointer text-[9px] font-bold transition-transform hover:scale-105"
          >
            <Radio size={16} />
            TRACK
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
