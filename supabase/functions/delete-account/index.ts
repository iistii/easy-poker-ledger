// Permanently deletes the calling user's Supabase Auth account.
//
// Security model:
//  - the caller must present a valid Authorization: Bearer <access_token>;
//  - the user id is taken from the *verified* token, never from the request
//    body, so a client cannot target another account;
//  - the service-role key exists only in this function's server-side
//    environment and is never returned, logged, or sent to the browser;
//  - deleting the auth.users row cascades to sessions, players, player_notes
//    and legal_acceptances, all of which reference auth.users(id)
//    ON DELETE CASCADE.
//
// Deno runtime. Not part of the frontend TypeScript project.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://easy-poker-ledger.vercel.app',
]

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed =
    origin && (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.vercel.app'))
      ? origin
      : ALLOWED_ORIGINS[ALLOWED_ORIGINS.length - 1]

  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(
  body: Record<string, unknown>,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin')

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, origin)
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'Unauthorized' }, 401, origin)
  }
  const accessToken = authHeader.slice('Bearer '.length).trim()
  if (accessToken === '') {
    return json({ error: 'Unauthorized' }, 401, origin)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    // Never echo which value is missing.
    console.error('delete-account: server is not configured')
    return json({ error: 'Server not configured' }, 500, origin)
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Verifies the token server-side and yields the caller's identity.
  const { data, error: userError } = await admin.auth.getUser(accessToken)
  if (userError || !data.user) {
    return json({ error: 'Unauthorized' }, 401, origin)
  }

  // The only id ever passed to deleteUser.
  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id)
  if (deleteError) {
    console.error('delete-account: deletion failed', deleteError.message)
    return json({ error: 'Deletion failed' }, 500, origin)
  }

  return json({ ok: true }, 200, origin)
})
