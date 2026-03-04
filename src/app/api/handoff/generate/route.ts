import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateHandoffBrief } from "@/utils/gemini";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { patientIds, shiftId } = body;

    if (!patientIds?.length || !shiftId) {
      return NextResponse.json(
        { error: "patientIds and shiftId are required" },
        { status: 400 }
      );
    }

    const { data: patients, error } = await supabase
      .from("patients")
      .select("*")
      .in("id", patientIds)
      .eq("status", "active");

    if (error) throw error;

    if (!patients?.length) {
      return NextResponse.json({ error: "No active patients found" }, { status: 404 });
    }

    const patientData = patients.map((p) => ({
      id: p.id,
      room: p.room || "Unknown",
      card_data: p.card_data || {},
    }));

    const brief = await generateHandoffBrief(patientData);

    return NextResponse.json(brief);
  } catch (error) {
    console.error("Error generating handoff:", error);
    return NextResponse.json({ error: "Failed to generate handoff" }, { status: 500 });
  }
}
