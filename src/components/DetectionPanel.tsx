import { useState } from 'react';
import { Camera, Volume2, AlertTriangle } from 'lucide-react';
import { Lane } from '../lib/supabase';

interface DetectionPanelProps {
  lanes: Lane[];
  onDetection: (laneId: string, imageConf: number, audioConf: number, type: 'IMAGE' | 'AUDIO' | 'MULTIMODAL') => void;
}

export function DetectionPanel({ lanes, onDetection }: DetectionPanelProps) {
  const [selectedLane, setSelectedLane] = useState<string>('');
  const [imageConfidence, setImageConfidence] = useState(0.85);
  const [audioConfidence, setAudioConfidence] = useState(0.80);
  const [detectionType, setDetectionType] = useState<'IMAGE' | 'AUDIO' | 'MULTIMODAL'>('MULTIMODAL');
  const [isSimulating, setIsSimulating] = useState(false);

  const handleManualDetection = () => {
    if (!selectedLane) return;
    onDetection(selectedLane, imageConfidence, audioConfidence, detectionType);
  };

  const startSimulation = () => {
    setIsSimulating(true);
    const interval = setInterval(() => {
      const randomLane = lanes[Math.floor(Math.random() * lanes.length)];
      const imgConf = 0.6 + Math.random() * 0.4;
      const audConf = 0.55 + Math.random() * 0.45;
      const types: ('IMAGE' | 'AUDIO' | 'MULTIMODAL')[] = ['IMAGE', 'AUDIO', 'MULTIMODAL'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      onDetection(randomLane.id, imgConf, audConf, randomType);
    }, 8000);

    setTimeout(() => {
      clearInterval(interval);
      setIsSimulating(false);
    }, 60000);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <AlertTriangle className="w-6 h-6 text-orange-500" />
        <h2 className="text-2xl font-bold text-gray-800">Emergency Detection</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Detection Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setDetectionType('IMAGE')}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                detectionType === 'IMAGE'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span className="text-sm font-medium">Image</span>
            </button>
            <button
              onClick={() => setDetectionType('AUDIO')}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                detectionType === 'AUDIO'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span className="text-sm font-medium">Audio</span>
            </button>
            <button
              onClick={() => setDetectionType('MULTIMODAL')}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                detectionType === 'MULTIMODAL'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
              }`}
            >
              <span className="text-sm font-medium">Multi</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Target Lane
          </label>
          <select
            value={selectedLane}
            onChange={(e) => setSelectedLane(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a lane</option>
            {lanes.map((lane) => (
              <option key={lane.id} value={lane.id}>
                {lane.direction} - Lane {lane.lane_number}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Image Confidence: {imageConfidence.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={imageConfidence}
            onChange={(e) => setImageConfidence(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0.0</span>
            <span className="text-red-600">Threshold: 0.75</span>
            <span>1.0</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Audio Confidence: {audioConfidence.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={audioConfidence}
            onChange={(e) => setAudioConfidence(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0.0</span>
            <span className="text-red-600">Threshold: 0.70</span>
            <span>1.0</span>
          </div>
        </div>

        <div className="flex gap-2 pt-4">
          <button
            onClick={handleManualDetection}
            disabled={!selectedLane}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            Trigger Detection
          </button>
          <button
            onClick={startSimulation}
            disabled={isSimulating}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isSimulating ? 'Simulating...' : 'Auto Simulate'}
          </button>
        </div>
      </div>
    </div>
  );
}
