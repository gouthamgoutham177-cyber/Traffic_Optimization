import { useEffect, useState, useRef } from 'react';
import { supabase, Lane, Junction } from './lib/supabase';
import { TrafficController, processDetection } from './services/trafficController';
import { JunctionOverview } from './components/JunctionOverview';
import { DetectionPanel } from './components/DetectionPanel';
import { EventLogs } from './components/EventLogs';

function App() {
  const [lanes, setLanes] = useState<Lane[]>([]);
  const [junction, setJunction] = useState<Junction | null>(null);
  const [mode, setMode] = useState<'NORMAL' | 'EMERGENCY'>('NORMAL');
  const [isSystemActive, setIsSystemActive] = useState(false);
  const controllerRef = useRef<TrafficController | null>(null);

  useEffect(() => {
    initializeSystem();

    const lanesChannel = supabase
      .channel('lanes_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'lanes',
        },
        () => {
          fetchLanes();
        }
      )
      .subscribe();

    const signalChannel = supabase
      .channel('signal_events_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'signal_events',
        },
        (payload) => {
          if (payload.new.mode === 'EMERGENCY') {
            setMode('EMERGENCY');
          } else {
            setMode('NORMAL');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(lanesChannel);
      supabase.removeChannel(signalChannel);
      if (controllerRef.current) {
        controllerRef.current.stop();
      }
    };
  }, []);

  const initializeSystem = async () => {
    const { data: junctionData } = await supabase
      .from('junctions')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (junctionData) {
      setJunction(junctionData);
      fetchLanes();

      controllerRef.current = new TrafficController(
        junctionData.id,
        junctionData.normal_cycle_duration,
        junctionData.emergency_lock_duration
      );
    }
  };

  const fetchLanes = async () => {
    const { data } = await supabase
      .from('lanes')
      .select('*')
      .order('lane_number');

    if (data) {
      setLanes(data);
    }
  };

  const startSystem = async () => {
    if (controllerRef.current) {
      await controllerRef.current.startNormalCycle();
      setIsSystemActive(true);
    }
  };

  const stopSystem = () => {
    if (controllerRef.current) {
      controllerRef.current.stop();
      setIsSystemActive(false);
    }
  };

  const handleDetection = async (
    laneId: string,
    imageConf: number,
    audioConf: number,
    type: 'IMAGE' | 'AUDIO' | 'MULTIMODAL'
  ) => {
    if (!junction || !controllerRef.current) return;

    const detectionEvent = await processDetection(
      junction.id,
      laneId,
      imageConf,
      audioConf,
      type
    );

    if (detectionEvent && detectionEvent.emergency_triggered) {
      await controllerRef.current.triggerEmergencyMode(laneId, detectionEvent.id);
    }
  };

  if (!junction) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing traffic control system...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Emergency Traffic Control System
            </h1>
            <p className="text-gray-600">
              Real-time AI-powered traffic signal optimization for emergency vehicles
            </p>
          </div>

          <div className="flex gap-4">
            {!isSystemActive ? (
              <button
                onClick={startSystem}
                className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors shadow-lg"
              >
                Start System
              </button>
            ) : (
              <button
                onClick={stopSystem}
                className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors shadow-lg"
              >
                Stop System
              </button>
            )}
          </div>
        </div>

        <JunctionOverview lanes={lanes} mode={mode} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <DetectionPanel lanes={lanes} onDetection={handleDetection} />
          </div>

          <div className="lg:col-span-2">
            <EventLogs junctionId={junction.id} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">System Architecture</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="font-semibold text-blue-600 mb-2">Detection Layer</div>
              <ul className="text-gray-600 space-y-1">
                <li>• YOLOv8 for ambulance detection</li>
                <li>• CNN for siren audio classification</li>
                <li>• Multimodal fusion engine</li>
              </ul>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="font-semibold text-green-600 mb-2">Control Layer</div>
              <ul className="text-gray-600 space-y-1">
                <li>• Real-time signal controller</li>
                <li>• Emergency override system</li>
                <li>• Normal cycle management</li>
              </ul>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="font-semibold text-purple-600 mb-2">Data Layer</div>
              <ul className="text-gray-600 space-y-1">
                <li>• Supabase real-time database</li>
                <li>• Event logging and analytics</li>
                <li>• WebSocket live updates</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
