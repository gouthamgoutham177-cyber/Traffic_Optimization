import { supabase, Lane, DetectionEvent } from '../lib/supabase';

export class TrafficController {
  private junctionId: string;
  private normalCycleDuration: number;
  private emergencyLockDuration: number;
  private isEmergencyMode: boolean = false;
  private currentCycleTimeout?: number;
  private emergencyTimeout?: number;

  constructor(junctionId: string, normalCycleDuration: number = 60, emergencyLockDuration: number = 30) {
    this.junctionId = junctionId;
    this.normalCycleDuration = normalCycleDuration;
    this.emergencyLockDuration = emergencyLockDuration;
  }

  async updateLaneSignal(laneId: string, newSignal: 'RED' | 'YELLOW' | 'GREEN', mode: 'NORMAL' | 'EMERGENCY', detectionId?: string) {
    const { data: lane } = await supabase
      .from('lanes')
      .select('current_signal')
      .eq('id', laneId)
      .maybeSingle();

    if (!lane) return;

    const previousSignal = lane.current_signal;

    await supabase
      .from('lanes')
      .update({ current_signal: newSignal, updated_at: new Date().toISOString() })
      .eq('id', laneId);

    await supabase
      .from('signal_events')
      .insert({
        junction_id: this.junctionId,
        lane_id: laneId,
        previous_state: previousSignal,
        new_state: newSignal,
        mode: mode,
        trigger_detection_id: detectionId,
      });
  }

  async triggerEmergencyMode(emergencyLaneId: string, detectionId: string) {
    if (this.isEmergencyMode) {
      return;
    }

    this.isEmergencyMode = true;

    if (this.currentCycleTimeout) {
      clearTimeout(this.currentCycleTimeout);
    }

    const { data: lanes } = await supabase
      .from('lanes')
      .select('*')
      .eq('junction_id', this.junctionId);

    if (!lanes) return;

    for (const lane of lanes) {
      if (lane.id === emergencyLaneId) {
        await this.updateLaneSignal(lane.id, 'GREEN', 'EMERGENCY', detectionId);
      } else {
        await this.updateLaneSignal(lane.id, 'RED', 'EMERGENCY', detectionId);
      }
    }

    this.emergencyTimeout = window.setTimeout(() => {
      this.resumeNormalMode();
    }, this.emergencyLockDuration * 1000);
  }

  async resumeNormalMode() {
    this.isEmergencyMode = false;

    if (this.emergencyTimeout) {
      clearTimeout(this.emergencyTimeout);
    }

    await this.startNormalCycle();
  }

  async startNormalCycle() {
    const { data: lanes } = await supabase
      .from('lanes')
      .select('*')
      .eq('junction_id', this.junctionId)
      .order('lane_number');

    if (!lanes || lanes.length === 0) return;

    const cycleLane = async (index: number) => {
      if (this.isEmergencyMode) return;

      const currentLane = lanes[index];

      for (const lane of lanes) {
        if (lane.id === currentLane.id) {
          await this.updateLaneSignal(lane.id, 'GREEN', 'NORMAL');
        } else {
          await this.updateLaneSignal(lane.id, 'RED', 'NORMAL');
        }
      }

      this.currentCycleTimeout = window.setTimeout(() => {
        cycleLane((index + 1) % lanes.length);
      }, this.normalCycleDuration * 1000);
    };

    cycleLane(0);
  }

  stop() {
    if (this.currentCycleTimeout) {
      clearTimeout(this.currentCycleTimeout);
    }
    if (this.emergencyTimeout) {
      clearTimeout(this.emergencyTimeout);
    }
  }
}

export async function processDetection(
  junctionId: string,
  laneId: string,
  imageConfidence: number,
  audioConfidence: number,
  detectionType: 'IMAGE' | 'AUDIO' | 'MULTIMODAL'
): Promise<DetectionEvent | null> {
  const IMAGE_THRESHOLD = 0.75;
  const AUDIO_THRESHOLD = 0.70;

  const combinedConfidence = (imageConfidence + audioConfidence) / 2;

  const emergencyTriggered =
    (detectionType === 'IMAGE' && imageConfidence > IMAGE_THRESHOLD) ||
    (detectionType === 'AUDIO' && audioConfidence > AUDIO_THRESHOLD) ||
    (detectionType === 'MULTIMODAL' && imageConfidence > IMAGE_THRESHOLD && audioConfidence > AUDIO_THRESHOLD);

  const { data, error } = await supabase
    .from('detection_events')
    .insert({
      junction_id: junctionId,
      lane_id: laneId,
      detection_type: detectionType,
      image_confidence: imageConfidence,
      audio_confidence: audioConfidence,
      combined_confidence: combinedConfidence,
      emergency_triggered: emergencyTriggered,
    })
    .select()
    .single();

  if (error) {
    console.error('Error logging detection:', error);
    return null;
  }

  return data;
}
