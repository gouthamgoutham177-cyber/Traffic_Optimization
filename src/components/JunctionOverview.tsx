import { useEffect, useState } from 'react';
import { MapPin, AlertCircle } from 'lucide-react';
import { Lane } from '../lib/supabase';
import { TrafficSignal } from './TrafficSignal';

interface JunctionOverviewProps {
  lanes: Lane[];
  mode: 'NORMAL' | 'EMERGENCY';
}

export function JunctionOverview({ lanes, mode }: JunctionOverviewProps) {
  const [activeLanes, setActiveLanes] = useState(0);

  useEffect(() => {
    setActiveLanes(lanes.filter((l) => l.current_signal === 'GREEN').length);
  }, [lanes]);

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg shadow-xl p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <MapPin className="w-8 h-8 text-blue-400" />
          <div>
            <h1 className="text-3xl font-bold text-white">Main Intersection</h1>
            <p className="text-gray-400 mt-1">Real-time Traffic Signal Monitor</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`px-6 py-3 rounded-lg font-bold text-lg ${
              mode === 'EMERGENCY'
                ? 'bg-red-600 text-white animate-pulse'
                : 'bg-green-600 text-white'
            }`}
          >
            {mode === 'EMERGENCY' ? (
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                EMERGENCY MODE
              </div>
            ) : (
              'NORMAL MODE'
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {lanes
          .sort((a, b) => a.lane_number - b.lane_number)
          .map((lane) => (
            <TrafficSignal key={lane.id} lane={lane} />
          ))}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <div className="bg-slate-700/50 rounded-lg p-4">
          <div className="text-gray-400 text-sm mb-1">Active Lanes</div>
          <div className="text-3xl font-bold text-white">{activeLanes}/{lanes.length}</div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4">
          <div className="text-gray-400 text-sm mb-1">Mode</div>
          <div className="text-3xl font-bold text-white">{mode}</div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4">
          <div className="text-gray-400 text-sm mb-1">Status</div>
          <div className="text-3xl font-bold text-green-400">Active</div>
        </div>
      </div>
    </div>
  );
}
