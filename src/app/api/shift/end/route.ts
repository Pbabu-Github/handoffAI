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
    const { shiftId } = body;

    const { data, error } = await supabase
      .from("shifts")
      .update({ ended_at: new Date().toISOString() })
      .eq("id", shiftId)
      .eq("nurse_id", user.id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error ending shift:", error);
    return NextResponse.json({ error: "Failed to end shift" }, { status: 500 });
  }
}
