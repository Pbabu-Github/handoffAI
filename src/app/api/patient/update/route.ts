import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractPatientCard } from "@/utils/gemini";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { patientId, rawInput, status } = body;

    if (!patientId) {
      return NextResponse.json({ error: "patientId is required" }, { status: 400 });
    }

    // Fetch existing patient
    const { data: existing, error: fetchError } = await supabase
      .from("patients")
      .select("*")
      .eq("id", patientId)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};

    if (status) {
      updates.status = status;
    }

    if (rawInput) {
      const cardData = await extractPatientCard(rawInput, existing.card_data || undefined);

      updates.card_data = {
        ...existing.card_data,
        ...cardData,
        rawInput: `${existing.raw_input || ""}\n---\n${rawInput}`,
        nurseId: user.id,
        shiftId: existing.shift_id,
        status: status || existing.status,
      };
      updates.patient_name = cardData.patientName || existing.patient_name;
      updates.chief_complaint = cardData.chiefComplaint || existing.chief_complaint;
      updates.esi_level = cardData.esiLevel || existing.esi_level;
      updates.escalation_active = cardData.escalationAlert?.active ?? existing.escalation_active;
      updates.raw_input = `${existing.raw_input || ""}\n---\n${rawInput}`;

      // Log the update
      await supabase.from("patient_updates").insert({
        patient_id: patientId,
        nurse_id: user.id,
        raw_input: rawInput,
        card_data: cardData,
      });
    }

    const { data, error } = await supabase
      .from("patients")
      .update(updates)
      .eq("id", patientId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error updating patient:", error);
    return NextResponse.json({ error: "Failed to update patient" }, { status: 500 });
  }
}
