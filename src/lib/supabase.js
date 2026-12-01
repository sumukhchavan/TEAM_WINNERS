import { createClient } from '@supabase/supabase-js'

// Support both Vite (import.meta.env.VITE_*) and Next.js (process.env.NEXT_PUBLIC_*) prefixes
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://pgaoaqiuoezcrdbudyyk.supabase.co'

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_NjO8SNVAGDChUuxhUSZGUA_x3RMoTtA'

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('placeholder')
)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null

/**
 * Fetch all initial market and ecosystem data from Supabase
 * Returns null if Supabase is offline or tables not yet migrated
 */
export async function fetchSupabaseData() {
  if (!supabase) return null

  try {
    const [pricesRes, mandisRes, buyersRes, transportersRes, storagesRes, poolsRes, contribsRes, notifsRes] =
      await Promise.all([
        supabase.from('mandi_prices').select('*'),
        supabase.from('mandis').select('*'),
        supabase.from('buyers').select('*').eq('status', 'approved'),
        supabase.from('transporters').select('*').eq('status', 'approved'),
        supabase.from('storages').select('*'),
        supabase.from('pools').select('*'),
        supabase.from('contributions').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('at', { ascending: false }).limit(20),
      ])

    // If any key table is missing (migration not run yet), return null to use IDB fallback
    if (pricesRes.error || mandisRes.error) {
      console.warn('[Supabase] Tables not detected or query failed, falling back to local IDB:', pricesRes.error?.message || mandisRes.error?.message)
      return null
    }

    return {
      mandiPrices: pricesRes.data || [],
      mandis: mandisRes.data || [],
      buyers: buyersRes.data || [],
      transporters: transportersRes.data || [],
      storages: storagesRes.data || [],
      pools: poolsRes.data || [],
      contributions: contribsRes.data || [],
      notifications: notifsRes.data || [],
    }
  } catch (err) {
    console.warn('[Supabase] Network/fetch error, falling back to IndexedDB:', err)
    return null
  }
}

/**
 * Atomic approval of transporter contribution:
 * Calls PostgreSQL function public.approve_transporter_contribution(contrib_id)
 */
export async function approveContributionRpc(contribId) {
  if (!supabase) return { success: false, error: 'Supabase client not initialized' }

  try {
    const { data, error } = await supabase.rpc('approve_transporter_contribution', {
      contrib_id: contribId,
    })
    if (error) throw error
    return { success: true, data }
  } catch (err) {
    console.error('[Supabase RPC Error]:', err)
    return { success: false, error: err.message }
  }
}

/**
 * Realtime subscription binder for live tables
 */
export function subscribeToRealtimeChanges(onTableChange) {
  if (!supabase) return () => {}

  const channel = supabase
    .channel('kisansetu-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'mandi_prices' },
      (payload) => onTableChange('mandiPrices', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'buyers' },
      (payload) => onTableChange('buyers', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'transporters' },
      (payload) => onTableChange('transporters', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'pools' },
      (payload) => onTableChange('pools', payload)
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'contributions' },
      (payload) => onTableChange('contributions', payload)
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications' },
      (payload) => onTableChange('notifications', payload)
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

