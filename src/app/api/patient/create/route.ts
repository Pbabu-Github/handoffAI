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
    const { rawInput, room, age, shiftId } = body;

    if (!rawInput || !shiftId) {
      return NextResponse.json(
        { error: "rawInput and shiftId are required" },
        { status: 400 }
      );
    }

    const cardData = await extractPatientCard(rawInput);

    const patientRecord = {
      shift_id: shiftId,
      patient_name: cardData.patientName || "Unknown Patient",
      room: room || cardData.room || "",
      age: age || cardData.age || null,
      chief_complaint: cardData.chiefComplaint || "",
      raw_input: rawInput,
      card_data: { ...cardData, rawInput, shiftId, nurseId: user.id, status: "active" },
      esi_level: cardData.esiLevel,
      escalation_active: cardData.escalationAlert?.active || false,
      status: "active",
    };

    const { data, error } = await supabase
      .from("patients")
      .insert(patientRecord)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error creating patient:", error);
    return NextResponse.json({ error: "Failed to create patient" }, { status: 500 });
  }
}
