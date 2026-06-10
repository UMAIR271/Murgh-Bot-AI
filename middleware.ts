import { updateSession } from '@/lib/supabase/proxy'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  // Refresh session on auth + API routes (server data fetches need valid cookies).
  matcher: ['/auth/:path*', '/api/:path*'],
}
