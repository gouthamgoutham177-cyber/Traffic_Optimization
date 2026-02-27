# Emergency Traffic Control System

A production-ready real-time intelligent traffic signal optimization system designed for emergency vehicles. This system provides the complete infrastructure and foundation that can be extended with actual ML models for ambulance detection and siren recognition.

## System Architecture

### Detection Layer
- **YOLOv8 Integration Ready** - Framework supports image-based ambulance detection
- **Audio CNN Ready** - Infrastructure for siren audio classification
- **Multimodal Fusion** - Combines image and audio confidence scores with configurable thresholds

### Control Layer
- **Real-time Signal Controller** - Manages traffic light states across all lanes
- **Emergency Override System** - Automatically switches to emergency mode when ambulance detected
- **Normal Cycle Management** - Handles standard traffic light rotation patterns

### Data Layer
- **Supabase Real-time Database** - All events and state changes stored and synced
- **Event Logging** - Complete audit trail of detections and signal changes
- **WebSocket Live Updates** - Instant UI updates across all connected clients

## Features

### Core Functionality
- 4-lane intersection management with configurable cycle duration
- Real-time traffic signal visualization
- Emergency detection simulation with confidence thresholds
- Comprehensive event logging and analytics
- Live dashboard with system status monitoring

### Detection System
- **Image Detection**: Threshold 0.75 (75% confidence)
- **Audio Detection**: Threshold 0.70 (70% confidence)
- **Multimodal Detection**: Both thresholds must be met
- Automatic emergency mode activation when thresholds exceeded

### Traffic Signal Logic
**Normal Mode:**
- Fixed timer cycle rotation across lanes
- Default 60-second cycle per lane

**Emergency Mode:**
- Detected lane immediately turns GREEN
- All other lanes turn RED
- System locks for 30 seconds
- Automatically resumes normal cycle after emergency

## Database Schema

### Tables
- `junctions` - Traffic intersection configurations
- `lanes` - Individual lane information and current state
- `detection_events` - All emergency vehicle detection logs
- `signal_events` - Complete signal state change history

All tables include Row Level Security (RLS) with public read access for monitoring.

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Real-time)
- **Icons**: Lucide React
- **Build Tool**: Vite

## Getting Started

### Prerequisites
- Node.js 18+
- Supabase account
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
Create a `.env` file with your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

3. The database schema is already created via migration

4. Start the development server:
```bash
npm run dev
```

## Usage

1. Click "Start System" to begin normal traffic light cycle
2. Use the Detection Panel to simulate emergency vehicle detection:
   - Select detection type (Image/Audio/Multimodal)
   - Choose target lane
   - Adjust confidence sliders
   - Click "Trigger Detection" or "Auto Simulate"
3. Watch the system automatically switch to emergency mode when thresholds are met
4. View real-time event logs in the dashboard

## Extending with Real ML Models

This system is designed to be extended with actual machine learning models:

### Adding YOLOv8 Ambulance Detection

1. Train your YOLOv8 model on ambulance dataset
2. Export model to ONNX or use Ultralytics Python API
3. Create a Supabase Edge Function for inference:
   - Accept video frames from frontend
   - Run YOLO inference
   - Return bounding boxes and confidence
4. Modify `src/services/trafficController.ts` to call your edge function

### Adding Audio Siren Detection

1. Train CNN model on siren audio dataset (using Librosa for spectrograms)
2. Export model for inference
3. Create edge function for audio processing:
   - Convert audio to Mel spectrogram
   - Run CNN classification
   - Return confidence score
4. Integrate with the detection pipeline

### Integration Points

**Frontend Integration:**
```typescript
// Replace simulation with real detection
const detectAmbulance = async (videoFrame: Blob) => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/detect-ambulance`, {
    method: 'POST',
    body: videoFrame
  });
  const { confidence } = await response.json();
  return confidence;
};
```

**Edge Function Template:**
```typescript
// supabase/functions/detect-ambulance/index.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(async (req: Request) => {
  const imageData = await req.blob();

  // TODO: Add your YOLO inference here
  const confidence = runYOLOInference(imageData);

  return new Response(JSON.stringify({ confidence }), {
    headers: { 'Content-Type': 'application/json' }
  });
});
```

## Configuration

Key parameters can be adjusted in the database:

```sql
UPDATE junctions SET
  normal_cycle_duration = 45,  -- seconds per lane
  emergency_lock_duration = 25  -- emergency mode duration
WHERE name = 'Main Intersection';
```

Confidence thresholds can be modified in `src/services/trafficController.ts`:

```typescript
const IMAGE_THRESHOLD = 0.75;  // Adjust as needed
const AUDIO_THRESHOLD = 0.70;  // Adjust as needed
```

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    Detection Layer                       │
├─────────────────────────────────────────────────────────┤
│  CCTV Camera → YOLOv8 → Image Confidence (0-1)         │
│  Microphone  → CNN    → Audio Confidence (0-1)         │
│                    ↓                                     │
│              Fusion Engine                              │
│         (Confidence Threshold Check)                    │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│                   Control Layer                          │
├─────────────────────────────────────────────────────────┤
│  If threshold met:                                      │
│    → Trigger Emergency Mode                            │
│    → Target Lane → GREEN                               │
│    → Other Lanes → RED                                 │
│    → Lock for 30s                                       │
│    → Resume Normal Cycle                               │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│                    Data Layer                            │
├─────────────────────────────────────────────────────────┤
│  Supabase Database:                                     │
│    - Log Detection Events                              │
│    - Log Signal Changes                                │
│    - Real-time Sync to Dashboard                       │
│    - Historical Analytics                              │
└─────────────────────────────────────────────────────────┘
```

## Future Enhancements

- [ ] Deploy actual YOLO model for ambulance detection
- [ ] Implement audio processing pipeline
- [ ] Add webcam/microphone integration
- [ ] Multi-junction coordination
- [ ] Advanced analytics dashboard
- [ ] Mobile app for emergency responders
- [ ] Integration with city traffic management systems

## License

This project is a production-ready foundation for emergency traffic control systems. Extend it with your own ML models and deploy it to help save lives.

## Notes

This is a simulation/demo system that demonstrates the complete architecture. The detection thresholds, cycle durations, and emergency lock times can all be adjusted based on real-world requirements and model performance.
