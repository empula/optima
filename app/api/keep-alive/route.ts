import { createClient } from "@supabase/supabase-js";

// Supabase ucretsiz plani, haftada yeterli kullanim gormeyen projeleri duraklatir.
// Vercel Cron bu adresi her gun bir kez cagirir; sitenin kendi baglantisiyla
// veritabanina bir yazma yapilir ve proje "aktif" sayilir.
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

  // keep_alive() tek satirlik keep_alive tablosuna zaman yazar (gercek okuma + yazma).
  // Onceki HEAD okumasi RLS yuzunden 0 satir donuyordu ve yetersiz sayilmis olabilir.
  const { data, error } = await supabase.rpc("keep_alive");

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 502 });
  }

  return Response.json({ ok: true, pinged_at: data, at: new Date().toISOString() });
}
