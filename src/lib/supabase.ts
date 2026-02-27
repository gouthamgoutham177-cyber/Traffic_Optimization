import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Junction {
  id: string;
  name: string;
  total_lanes: number;
  normal_cycle_duration: number;
  emergency_lock_duration: number;
  created_at: string;
}

export interface Lane {
  id: string;
  junction_id: string;
  lane_number: number;
  direction: string;
  current_signal: 'RED' | 'YELLOW' | 'GREEN';
  updated_at: string;
}

export interface DetectionEvent {
  id: string;
  junction_id: string;
  lane_id: string;
  detection_type: 'IMAGE' | 'AUDIO' | 'MULTIMODAL';
  image_confidence: number;
  audio_confidence: number;
  combined_confidence: number;
  emergency_triggered: boolean;
  detected_at: string;
}

export interface SignalEvent {
  id: string;
  junction_id: string;
  lane_id: string;
  previous_state: string;
  new_state: string;
  mode: 'NORMAL' | 'EMERGENCY';
  trigger_detection_id?: string;
  changed_at: string;
}
