-- PLAYFORM order tracking schema (PostgreSQL)
-- No card numbers or CVV values are stored here.
-- Customer shipping data should be fetched from the verified payment session
-- when required and not retained longer than operationally necessary.

CREATE TABLE IF NOT EXISTS playform_orders (
  id TEXT PRIMARY KEY,
  payment_session_id TEXT UNIQUE NOT NULL,
  payment_intent_id TEXT UNIQUE,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  fulfilment_status TEXT NOT NULL DEFAULT 'awaiting_payment',
  cj_order_id TEXT UNIQUE,
  cj_order_number TEXT,
  logistic_name TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  last_tracking_status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS playform_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'received',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  error_code TEXT
);

CREATE INDEX IF NOT EXISTS playform_orders_tracking_idx
  ON playform_orders (tracking_number)
  WHERE tracking_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS playform_orders_status_idx
  ON playform_orders (fulfilment_status, updated_at DESC);
