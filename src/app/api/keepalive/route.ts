import { NextResponse } from "next/server";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

/**
 * Called daily by the Vercel cron in vercel.json. Supabase pauses free
 * projects after 7 days without activity; one small query counts as activity.
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` when that variable is set.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  const { error } = await supabase().from("users").select("id").limit(1);
  if (error) {
    console.error("keepalive failed", error);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
