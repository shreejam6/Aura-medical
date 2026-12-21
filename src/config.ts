/**
 * Shared database. Leave both empty and the site keeps bookings in each visitor's own browser.
 * Both values are meant to be public: the rules in supabase/setup.sql protect the data.
 * Never put a secret or service_role key here.
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? 'https://rcbmspbqjgwtnzgxnmnh.supabase.co'
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_b-bEAJJjOIY7efkaTURAWA_wC3mOU4i'
