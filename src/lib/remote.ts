import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'

export const SHARED = !!(SUPABASE_URL && SUPABASE_KEY)
const client = SHARED ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

const TEXT: Record<string, string> = {
  slot_taken: 'That slot was just booked by someone else. Please pick another time.',
  slot_unavailable: 'That time is no longer available. Please pick another.',
  doctor_unavailable: 'This doctor is no longer taking bookings. Please choose another.',
  too_many_for_phone: 'This mobile number already has five upcoming bookings. Cancel one first.',
  busy_now: 'We’re getting a lot of requests right now. Please try again in an hour.',
  bad_details: 'Some details weren’t accepted. Check them and try again.',
  cannot_cancel: 'This appointment can no longer be cancelled.',
  not_found: 'This appointment no longer exists.',
  not_admin: 'Your sign-in has ended. Please sign in again.',
}
export class RemoteError extends Error {
  code: string
  constructor(code: string) {
    super(TEXT[code] ?? 'We couldn’t reach the booking service. Check your connection and try again.')
    this.code = code
  }
}

/** Calls one of the database functions defined in supabase/setup.sql. */
export const call = async <T>(fn: string, args: Record<string, unknown> = {}): Promise<T> => {
  const { data, error } = await client!.rpc(fn, args)
  if (error) throw new RemoteError(error.message in TEXT ? error.message : /JWT|permission denied/i.test(error.message) ? 'not_admin' : 'offline')
  return data as T
}
export const hasSession = async () => !!(await client!.auth.getSession()).data.session
export const passwordSignIn = async (email: string, password: string) => {
  const { error } = await client!.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.status === 400 ? 'That email and password don’t match.' : 'Sign-in isn’t available right now. Check your connection and try again.')
}
export const endSession = () => client!.auth.signOut({ scope: 'local' })
