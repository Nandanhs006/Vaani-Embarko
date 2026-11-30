export interface Community {
  id: number;
  slug: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
}

export interface Grievance {
  id: number;
  community_id: number;
  audio_url?: string;
  spoken_language: string;
  content: string;
  translated_content?: string;
  category: string;
  urgency: string;
  urgency_score: number;
  landmarks?: string;
  latitude?: number;
  longitude?: number;
  citizen_phone?: string;
  before_image_url?: string;
  after_image_url?: string;
  resolver_note?: string;
  assigned_resolver?: string;
  escalation_contact?: string;
  status: 'Reported' | 'In Progress' | 'Resolved' | 'Escalated';
  upvotes_count: number;
  created_at: string;
  resolved_at?: string;
}

export interface VoiceTranscription {
  transcript: string;
  translated_text: string;
  detected_language: string;
  category: string;
  urgency: string;
  landmarks?: string;
  ai_status: string;
}

export interface BootstrapState {
  is_configured: boolean;
  demo_mode: boolean;
  community?: Community | null;
  communities: Community[];
}
