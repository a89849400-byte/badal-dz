import { ACTIVE_BACKEND } from '../lib/supabase';
import {
  adminApi as localAdminApi,
  authApi as localAuthApi,
  chatApi as localChatApi,
  exchangesApi as localExchangesApi,
  listingsApi as localListingsApi,
  notificationsApi as localNotificationsApi,
  profileApi as localProfileApi,
} from './localApi';
import {
  subscribeToSupabaseRealtime,
  supabaseAdminApi,
  supabaseAuthApi,
  supabaseChatApi,
  supabaseExchangesApi,
  supabaseListingsApi,
  supabaseNotificationsApi,
  supabaseProfileApi,
} from './supabaseApi';

export { ACTIVE_BACKEND };

export const API_PROVIDER = ACTIVE_BACKEND;

const useSupabase = ACTIVE_BACKEND === 'supabase';

export const authApi = useSupabase ? supabaseAuthApi : localAuthApi;
export const profileApi = useSupabase ? supabaseProfileApi : localProfileApi;
export const listingsApi = useSupabase ? supabaseListingsApi : localListingsApi;
export const exchangesApi = useSupabase ? supabaseExchangesApi : localExchangesApi;
export const chatApi = useSupabase ? supabaseChatApi : localChatApi;
export const notificationsApi = useSupabase ? supabaseNotificationsApi : localNotificationsApi;
export const adminApi = useSupabase ? supabaseAdminApi : localAdminApi;

export function subscribeToRealtimeUpdates(
  userId: string,
  callbacks: {
    onMessage?: () => void;
    onNotification?: () => void;
    onOffer?: () => void;
  }
): () => void {
  if (!useSupabase) return () => {};
  return subscribeToSupabaseRealtime(userId, callbacks);
}
