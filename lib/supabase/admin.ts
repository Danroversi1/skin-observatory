import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { supabaseUrl } from './config';

/** Service-role client. Server only: bypasses RLS. Never import from client code. */
export function getAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) return null;
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
