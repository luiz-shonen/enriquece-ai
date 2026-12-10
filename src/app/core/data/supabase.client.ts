import { Injectable } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../../../environments/supabase-config';

/** The one Supabase client of the app (auth session kept in localStorage by supabase-js). */
@Injectable({ providedIn: 'root' })
export class SupabaseClientService {
  private instance: SupabaseClient | null = null;

  get client(): SupabaseClient {
    this.instance ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    return this.instance;
  }
}
