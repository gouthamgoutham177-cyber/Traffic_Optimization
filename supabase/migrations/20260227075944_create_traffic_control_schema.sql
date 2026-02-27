/*
  # Emergency Traffic Control System Database Schema

  ## Overview
  Creates the database structure for a real-time intelligent traffic signal 
  optimization system for emergency vehicles.

  ## New Tables
  
  ### `junctions`
  Stores traffic junction/intersection configurations
  - `id` (uuid, primary key)
  - `name` (text) - Junction identifier
  - `total_lanes` (integer) - Number of lanes at junction
  - `normal_cycle_duration` (integer) - Normal timer cycle in seconds
  - `emergency_lock_duration` (integer) - Emergency mode lock duration
  - `created_at` (timestamptz)
  
  ### `lanes`
  Stores individual lane information for each junction
  - `id` (uuid, primary key)
  - `junction_id` (uuid, foreign key)
  - `lane_number` (integer) - Lane identifier (1-4)
  - `direction` (text) - North/South/East/West
  - `current_signal` (text) - RED/YELLOW/GREEN
  - `updated_at` (timestamptz)
  
  ### `detection_events`
  Logs all emergency vehicle detection events
  - `id` (uuid, primary key)
  - `junction_id` (uuid, foreign key)
  - `lane_id` (uuid, foreign key)
  - `detection_type` (text) - IMAGE/AUDIO/MULTIMODAL
  - `image_confidence` (numeric) - YOLO detection confidence (0-1)
  - `audio_confidence` (numeric) - Siren detection confidence (0-1)
  - `combined_confidence` (numeric) - Fused confidence score
  - `emergency_triggered` (boolean) - Whether emergency mode was activated
  - `detected_at` (timestamptz)
  
  ### `signal_events`
  Logs all traffic signal state changes
  - `id` (uuid, primary key)
  - `junction_id` (uuid, foreign key)
  - `lane_id` (uuid, foreign key)
  - `previous_state` (text) - Previous signal state
  - `new_state` (text) - New signal state
  - `mode` (text) - NORMAL/EMERGENCY
  - `trigger_detection_id` (uuid, foreign key, nullable)
  - `changed_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Public read access for real-time monitoring
  - Restricted write access (service role only)
*/

-- Create junctions table
CREATE TABLE IF NOT EXISTS junctions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  total_lanes integer DEFAULT 4,
  normal_cycle_duration integer DEFAULT 60,
  emergency_lock_duration integer DEFAULT 30,
  created_at timestamptz DEFAULT now()
);

-- Create lanes table
CREATE TABLE IF NOT EXISTS lanes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  junction_id uuid REFERENCES junctions(id) ON DELETE CASCADE,
  lane_number integer NOT NULL,
  direction text NOT NULL,
  current_signal text DEFAULT 'RED',
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_lane_number CHECK (lane_number >= 1 AND lane_number <= 4),
  CONSTRAINT valid_signal CHECK (current_signal IN ('RED', 'YELLOW', 'GREEN')),
  CONSTRAINT valid_direction CHECK (direction IN ('NORTH', 'SOUTH', 'EAST', 'WEST'))
);

-- Create detection_events table
CREATE TABLE IF NOT EXISTS detection_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  junction_id uuid REFERENCES junctions(id) ON DELETE CASCADE,
  lane_id uuid REFERENCES lanes(id) ON DELETE CASCADE,
  detection_type text NOT NULL,
  image_confidence numeric DEFAULT 0,
  audio_confidence numeric DEFAULT 0,
  combined_confidence numeric DEFAULT 0,
  emergency_triggered boolean DEFAULT false,
  detected_at timestamptz DEFAULT now(),
  CONSTRAINT valid_detection_type CHECK (detection_type IN ('IMAGE', 'AUDIO', 'MULTIMODAL')),
  CONSTRAINT valid_confidence CHECK (
    image_confidence >= 0 AND image_confidence <= 1 AND
    audio_confidence >= 0 AND audio_confidence <= 1 AND
    combined_confidence >= 0 AND combined_confidence <= 1
  )
);

-- Create signal_events table
CREATE TABLE IF NOT EXISTS signal_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  junction_id uuid REFERENCES junctions(id) ON DELETE CASCADE,
  lane_id uuid REFERENCES lanes(id) ON DELETE CASCADE,
  previous_state text NOT NULL,
  new_state text NOT NULL,
  mode text DEFAULT 'NORMAL',
  trigger_detection_id uuid REFERENCES detection_events(id) ON DELETE SET NULL,
  changed_at timestamptz DEFAULT now(),
  CONSTRAINT valid_mode CHECK (mode IN ('NORMAL', 'EMERGENCY'))
);

-- Enable Row Level Security
ALTER TABLE junctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lanes ENABLE ROW LEVEL SECURITY;
ALTER TABLE detection_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE signal_events ENABLE ROW LEVEL SECURITY;

-- Public read access policies
CREATE POLICY "Public can view junctions"
  ON junctions FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can view lanes"
  ON lanes FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can view detection events"
  ON detection_events FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can view signal events"
  ON signal_events FOR SELECT
  TO public
  USING (true);

-- Service role can insert/update (for backend operations)
CREATE POLICY "Service role can insert detection events"
  ON detection_events FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update lanes"
  ON lanes FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can insert signal events"
  ON signal_events FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Insert default junction and lanes
INSERT INTO junctions (name, total_lanes, normal_cycle_duration, emergency_lock_duration)
VALUES ('Main Intersection', 4, 60, 30)
ON CONFLICT DO NOTHING;

-- Insert 4 lanes for the default junction
DO $$
DECLARE
  junction_id uuid;
BEGIN
  SELECT id INTO junction_id FROM junctions WHERE name = 'Main Intersection' LIMIT 1;
  
  IF junction_id IS NOT NULL THEN
    INSERT INTO lanes (junction_id, lane_number, direction, current_signal)
    VALUES 
      (junction_id, 1, 'NORTH', 'GREEN'),
      (junction_id, 2, 'SOUTH', 'RED'),
      (junction_id, 3, 'EAST', 'RED'),
      (junction_id, 4, 'WEST', 'RED')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_detection_events_junction ON detection_events(junction_id);
CREATE INDEX IF NOT EXISTS idx_detection_events_detected_at ON detection_events(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_signal_events_junction ON signal_events(junction_id);
CREATE INDEX IF NOT EXISTS idx_signal_events_changed_at ON signal_events(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_lanes_junction ON lanes(junction_id);