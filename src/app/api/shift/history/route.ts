import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: shifts, error } = await supabase
      .from("shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .order("started_at", { ascending: false });

    if (error) throw error;

    const shiftIds = (shifts || []).map((s) => s.id);

    const [patientsResult, handoffsResult] = await Promise.all([
      supabase
        .from("patients")
        .select("*")
        .in("shift_id", shiftIds),
      supabase
        .from("handoff_logs")
        .select("*, from_nurse:nurses!handoff_logs_from_nurse_id_fkey(*), to_nurse:nurses!handoff_logs_to_nurse_id_fkey(*)")
        .or(`from_nurse_id.eq.${user.id},to_nurse_id.eq.${user.id}`)
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json({
      shifts,
      patients: patientsResult.data || [],
      handoffs: handoffsResult.data || [],
    });
  } catch (error) {
    console.error("Error fetching shift history:", error);
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
  }
}
