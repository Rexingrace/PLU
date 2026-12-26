CREATE TABLE IF NOT EXISTS roles (
  id text PRIMARY KEY,
  display_name text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS permissions (
  id text PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id text NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id text NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  role_id text NOT NULL REFERENCES roles(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  scope_type text CHECK (
    scope_type IS NULL OR scope_type IN (
      'national', 'region', 'district', 'subcounty', 'parish', 'diaspora_chapter', 'member'
    )
  ),
  scope_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username));
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  csrf_token_hash char(64) NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS login_rate_limits (
  ip_hash char(64) PRIMARY KEY,
  attempts integer NOT NULL,
  window_started_at timestamptz NOT NULL,
  blocked_until timestamptz
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO roles (id, display_name) VALUES
  ('administrator', 'Admin'),
  ('secretary', 'Secretary'),
  ('mobilizer', 'Mobilizer'),
  ('district', 'District Officer'),
  ('finance', 'Finance Officer'),
  ('member', 'Member'),
  ('leadership', 'National Leadership')
ON CONFLICT (id) DO NOTHING;

INSERT INTO permissions (id) VALUES
  ('view_dashboard'),
  ('view_members'),
  ('manage_members'),
  ('register_members'),
  ('approve_members'),
  ('reject_members'),
  ('verify_credentials'),
  ('manage_districts'),
  ('manage_roles'),
  ('manage_strategies'),
  ('manage_recruitments'),
  ('view_reports'),
  ('export_data'),
  ('manage_settings'),
  ('view_audit_logs'),
  ('manage_users'),
  ('manage_system_config'),
  ('view_secretary_desk'),
  ('manage_finance'),
  ('verify_ledger')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id) VALUES
  ('administrator', 'view_dashboard'),
  ('administrator', 'view_members'),
  ('administrator', 'manage_members'),
  ('administrator', 'register_members'),
  ('administrator', 'approve_members'),
  ('administrator', 'reject_members'),
  ('administrator', 'verify_credentials'),
  ('administrator', 'manage_districts'),
  ('administrator', 'manage_roles'),
  ('administrator', 'manage_strategies'),
  ('administrator', 'manage_recruitments'),
  ('administrator', 'view_reports'),
  ('administrator', 'export_data'),
  ('administrator', 'manage_settings'),
  ('administrator', 'view_audit_logs'),
  ('administrator', 'manage_users'),
  ('administrator', 'view_secretary_desk'),
  ('administrator', 'verify_ledger'),
  ('secretary', 'view_dashboard'),
  ('secretary', 'view_members'),
  ('secretary', 'manage_members'),
  ('secretary', 'register_members'),
  ('secretary', 'approve_members'),
  ('secretary', 'reject_members'),
  ('secretary', 'verify_credentials'),
  ('secretary', 'manage_strategies'),
  ('secretary', 'manage_recruitments'),
  ('secretary', 'view_reports'),
  ('secretary', 'export_data'),
  ('secretary', 'view_secretary_desk'),
  ('secretary', 'view_audit_logs'),
  ('secretary', 'verify_ledger'),
  ('mobilizer', 'view_dashboard'),
  ('mobilizer', 'view_members'),
  ('mobilizer', 'register_members'),
  ('mobilizer', 'manage_recruitments'),
  ('district', 'view_dashboard'),
  ('district', 'view_members'),
  ('district', 'register_members'),
  ('district', 'approve_members'),
  ('district', 'verify_credentials'),
  ('district', 'manage_districts'),
  ('district', 'manage_recruitments'),
  ('district', 'view_reports'),
  ('finance', 'view_dashboard'),
  ('finance', 'view_reports'),
  ('finance', 'export_data'),
  ('finance', 'manage_finance'),
  ('member', 'view_dashboard'),
  ('leadership', 'view_dashboard'),
  ('leadership', 'view_members'),
  ('leadership', 'view_reports'),
  ('leadership', 'view_secretary_desk'),
  ('leadership', 'verify_ledger'),
  ('leadership', 'export_data')
ON CONFLICT DO NOTHING;
