
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS guests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  whatsapp TEXT,
  email TEXT,
  document_id TEXT,
  country TEXT,
  language TEXT DEFAULT 'es',
  marketing_opt_in BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel TEXT NOT NULL,
  first_message TEXT,
  intent TEXT,
  score INT DEFAULT 0,
  status TEXT DEFAULT 'new',
  guest_id UUID REFERENCES guests(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lobby_reservation_id TEXT,
  guest_id UUID REFERENCES guests(id) NOT NULL,
  checkin DATE NOT NULL,
  checkout DATE NOT NULL,
  adults INT NOT NULL,
  kids INT DEFAULT 0,
  room_type TEXT,
  total_cents BIGINT NOT NULL,
  currency TEXT DEFAULT 'COP',
  status TEXT DEFAULT 'pending',
  source TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id),
  provider TEXT NOT NULL,
  provider_id TEXT,
  reference TEXT UNIQUE,
  amount_cents BIGINT,
  currency TEXT DEFAULT 'COP',
  status TEXT,
  raw_webhook JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS addons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  price_cents BIGINT NOT NULL,
  unit TEXT DEFAULT 'unit',
  active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS booking_addons (
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  addon_id UUID REFERENCES addons(id),
  qty INT NOT NULL DEFAULT 1,
  price_cents BIGINT NOT NULL,
  PRIMARY KEY (booking_id, addon_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel TEXT NOT NULL,
  guest_id UUID REFERENCES guests(id),
  direction TEXT NOT NULL,
  text TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_guest ON bookings(guest_id);
CREATE INDEX IF NOT EXISTS idx_messages_guest ON messages(guest_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
