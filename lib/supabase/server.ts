import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from './config';

/** Server client bound to the request cookies (acts as the signed-in user; RLS applies). */
export async function getServerClient() {
  if (!supabaseConfigured) return null;
  const store = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are refreshed in proxy.ts instead.
        }
      },
    },
  });
}
