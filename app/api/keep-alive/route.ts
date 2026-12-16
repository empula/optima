import { createClient } from "@supabase/supabase-js";

// Supabase ucretsiz plani, haftada yeterli kullanim gormeyen projeleri duraklatir.
// Vercel Cron bu adresi her gun bir kez cagirir; sitenin kendi baglantisiyla
// veritabanindan tek bir okuma yapilir ve proje "aktif" sayilir.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return Response.json({ ok: false, error: "supabase env missing" }, { status: 500 });
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase
    .from("subscriptions")
    .select("id", { count: "exact", head: true })
    .limit(1);

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 502 });
  }

  return Response.json({ ok: true, at: new Date().toISOString() });
}
