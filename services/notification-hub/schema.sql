CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_channel_created_at
  ON notifications (channel, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_priority_created_at
  ON notifications (priority, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_channel_priority_created_at
  ON notifications (channel, priority, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at
  ON notifications (created_at DESC);
