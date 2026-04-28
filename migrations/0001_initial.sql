CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  created_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE sites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'demo-user',
  subdomain TEXT UNIQUE NOT NULL,
  active_version TEXT NOT NULL,
  created_at INTEGER DEFAULT (unixepoch()),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE deployments (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL,
  version TEXT NOT NULL,
  file_count INTEGER DEFAULT 0,
  total_bytes INTEGER DEFAULT 0,
  created_at INTEGER DEFAULT (unixepoch()),
  FOREIGN KEY (site_id) REFERENCES sites(id)
);

CREATE INDEX idx_sites_subdomain ON sites(subdomain);
CREATE INDEX idx_deployments_site_id ON deployments(site_id);

INSERT INTO users (id, email) VALUES ('demo-user', 'demo@flareflow.dev');