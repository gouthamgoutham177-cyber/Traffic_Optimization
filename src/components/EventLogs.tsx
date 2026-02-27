import { useEffect, useState } from 'react';
import { Activity, Camera, Volume2, Layers } from 'lucide-react';
import { supabase, DetectionEvent, Lane } from '../lib/supabase';

interface EventLogsProps {
  junctionId: string;
}

export function EventLogs({ junctionId }: EventLogsProps) {
  const [events, setEvents] = useState<(DetectionEvent & { lane?: Lane })[]>([]);

  useEffect(() => {
    fetchEvents();

    const channel = supabase
      .channel('detection_events_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'detection_events',
          filter: `junction_id=eq.${junctionId}`,
        },
        () => {
          fetchEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [junctionId]);

  const fetchEvents = async () => {
    const { data } = await supabase
      .from('detection_events')
      .select(`
        *,
        lane:lanes(*)
      `)
      .eq('junction_id', junctionId)
      .order('detected_at', { ascending: false })
      .limit(20);

    if (data) {
      setEvents(data as any);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'IMAGE':
        return <Camera className="w-4 h-4" />;
      case 'AUDIO':
        return <Volume2 className="w-4 h-4" />;
      case 'MULTIMODAL':
        return <Layers className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <Activity className="w-6 h-6 text-blue-500" />
        <h2 className="text-2xl font-bold text-gray-800">Detection Events</h2>
      </div>

      <div className="overflow-y-auto max-h-96">
        <table className="w-full">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Time
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Lane
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Image
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Audio
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {new Date(event.detected_at).toLocaleTimeString()}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {getIcon(event.detection_type)}
                    <span className="text-sm text-gray-900">{event.detection_type}</span>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {event.lane?.direction || 'N/A'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className={`h-2 rounded-full ${
                          event.image_confidence > 0.75 ? 'bg-green-500' : 'bg-yellow-500'
                        }`}
                        style={{ width: `${event.image_confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-600">{(event.image_confidence * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className={`h-2 rounded-full ${
                          event.audio_confidence > 0.70 ? 'bg-green-500' : 'bg-yellow-500'
                        }`}
                        style={{ width: `${event.audio_confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-600">{(event.audio_confidence * 100).toFixed(0)}%</span>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {event.emergency_triggered ? (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      Emergency
                    </span>
                  ) : (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                      Ignored
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {events.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No detection events yet. Trigger a detection to see events.
          </div>
        )}
      </div>
    </div>
  );
}
