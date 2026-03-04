import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { shiftId, toNurseId, patientIds, handoffText, audioUrl } = body;

    if (!shiftId || !patientIds?.length) {
      return NextResponse.json(
        { error: "shiftId and patientIds are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("handoff_logs")
      .insert({
        shift_id: shiftId,
        from_nurse_id: user.id,
        to_nurse_id: toNurseId || null,
        patient_ids: patientIds,
        handoff_text: handoffText || null,
        audio_url: audioUrl || null,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error logging handoff:", error);
    return NextResponse.json({ error: "Failed to log handoff" }, { status: 500 });
  }
}
