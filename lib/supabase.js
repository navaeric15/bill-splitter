"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null when .env.local hasn't been set up yet, so pages can show a helpful message.
export const supabase = url && anonKey ? createClient(url, anonKey) : null;

export const SETUP_MESSAGE =
  "Supabase isn't configured yet. Copy .env.local.example to .env.local, add your project URL and anon key, then restart the dev server.";

// Current auth session. `loading` is true until Supabase has checked for a saved login.
export function useSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, loading };
}
