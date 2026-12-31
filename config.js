// Paste your two values here. Never paste a secret or service_role key.
const SUPABASE_URL = "https://zqdjjzqkvpfpwdjsrglv.supabase.co";
const SUPABASE_KEY = "sb_publishable_BOAsYmxhNYY2a-TG4_LZlA_-eraFsRz";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
