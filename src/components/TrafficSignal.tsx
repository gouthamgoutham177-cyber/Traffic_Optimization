import { Lane } from '../lib/supabase';

interface TrafficSignalProps {
  lane: Lane;
}

export function TrafficSignal({ lane }: TrafficSignalProps) {
  return (
    <div className="flex flex-col items-center bg-gray-900 rounded-lg p-6 shadow-xl">
      <div className="text-white font-bold mb-2 text-lg">{lane.direction}</div>
      <div className="text-gray-400 text-sm mb-4">Lane {lane.lane_number}</div>

      <div className="bg-black rounded-lg p-4 space-y-3">
        <div
          className={`w-16 h-16 rounded-full border-4 transition-all duration-300 ${
            lane.current_signal === 'RED'
              ? 'bg-red-500 border-red-600 shadow-lg shadow-red-500/50'
              : 'bg-red-900 border-red-950'
          }`}
        />
        <div
          className={`w-16 h-16 rounded-full border-4 transition-all duration-300 ${
            lane.current_signal === 'YELLOW'
              ? 'bg-yellow-400 border-yellow-500 shadow-lg shadow-yellow-400/50'
              : 'bg-yellow-900 border-yellow-950'
          }`}
        />
        <div
          className={`w-16 h-16 rounded-full border-4 transition-all duration-300 ${
            lane.current_signal === 'GREEN'
              ? 'bg-green-500 border-green-600 shadow-lg shadow-green-500/50'
              : 'bg-green-900 border-green-950'
          }`}
        />
      </div>

      <div className={`mt-4 px-3 py-1 rounded-full text-sm font-semibold ${
        lane.current_signal === 'RED' ? 'bg-red-500/20 text-red-300' :
        lane.current_signal === 'YELLOW' ? 'bg-yellow-500/20 text-yellow-300' :
        'bg-green-500/20 text-green-300'
      }`}>
        {lane.current_signal}
      </div>
    </div>
  );
}
