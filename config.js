// Paste your two values here. Never paste a secret or service_role key.
const SUPABASE_URL = "https://llksfhvyygwsmouodplj.supabase.co";
const SUPABASE_KEY = "sb_publishable__SwHvmTndmcfimhL8mBvhg_OF6cYGMz";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
