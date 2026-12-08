import { NextResponse, type NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase/server';

// Completes the email magic-link sign-in, then claims any pending invitation.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const cookieNext = request.cookies.get('so_next')?.value;
  const next = url.searchParams.get('next') ?? (cookieNext ? decodeURIComponent(cookieNext) : '/');
  const dest = new URL(next.startsWith('/') && !next.startsWith('//') ? next : '/', url.origin);
  const supabase = await getServerClient();
  if (!supabase || !code) {
    return NextResponse.redirect(new URL('/login?error=link', url.origin));
  }
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/login?error=link', url.origin));
  }
  await supabase.rpc('claim_invite');
  const res = NextResponse.redirect(dest);
  res.cookies.delete('so_next');
  return res;
}
