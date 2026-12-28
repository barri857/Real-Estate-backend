CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) >= 2),
  email text NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 120),
  type text NOT NULL CHECK (type IN ('apartment','house','office')),
  city text NOT NULL CHECK (length(trim(city)) BETWEEN 2 AND 60),
  address text NOT NULL DEFAULT '',
  area_m2 numeric(12,2) NOT NULL CHECK (area_m2 > 10 AND area_m2 <= 100000),
  rooms integer NOT NULL CHECK (rooms BETWEEN 0 AND 20),
  price numeric(15,2) NOT NULL CHECK (price > 0 AND price <= 100000000000),
  deal_type text NOT NULL CHECK (deal_type IN ('sale','rent')),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  viewing_count integer NOT NULL DEFAULT 0 CHECK (viewing_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (type = 'apartment' OR rooms > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS properties_unique_listing
  ON properties (lower(trim(title)), lower(trim(city)), deal_type);
CREATE INDEX IF NOT EXISTS properties_agent_idx ON properties(agent_id);
CREATE INDEX IF NOT EXISTS properties_title_idx ON properties(title);
CREATE INDEX IF NOT EXISTS properties_city_idx ON properties(city);
CREATE INDEX IF NOT EXISTS properties_type_idx ON properties(type);

CREATE TABLE IF NOT EXISTS viewings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE RESTRICT,
  agent_id uuid NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  client_email text NOT NULL CHECK (position('@' IN client_email) > 1),
  scheduled_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(property_id, scheduled_at),
  UNIQUE(agent_id, scheduled_at)
);
CREATE INDEX IF NOT EXISTS viewings_property_idx ON viewings(property_id);
CREATE INDEX IF NOT EXISTS viewings_agent_idx ON viewings(agent_id);
CREATE INDEX IF NOT EXISTS viewings_scheduled_idx ON viewings(scheduled_at);
