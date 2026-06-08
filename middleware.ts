import { updateSession } from '@/lib/supabase/proxy'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  // Only run Supabase session refresh on auth routes.
  // Running on every page caused 2-3s delays on repeat visits in normal browser windows.
  matcher: ['/auth/:path*'],
}
