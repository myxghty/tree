// ---------- Settings ----------
const CONFIG = {
  supabaseUrl: "https://ydnulckyuiginmkawfps.supabase.co",
  supabaseAnonKey: "sb_publishable_4TLDb0kZz_2QuhRUO7JlEw_P5nRfQzs",
  maxName: 30,
  maxMessage: 200
};

// ---------- Tidy up the URL ----------
if (CONFIG.supabaseUrl) {
  let u = CONFIG.supabaseUrl.trim();
  if (!/^https?:\/\//.test(u)) u = "https://" + u;
  u = u.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
  CONFIG.supabaseUrl = u;
}