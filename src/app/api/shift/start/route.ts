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
    const { unit } = body;

    // End any existing active shift first
    await supabase
      .from("shifts")
      .update({ ended_at: new Date().toISOString() })
      .eq("nurse_id", user.id)
      .is("ended_at", null);

    const { data, error } = await supabase
      .from("shifts")
      .insert({ nurse_id: user.id, unit: unit || "ER" })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error starting shift:", error);
    return NextResponse.json({ error: "Failed to start shift" }, { status: 500 });
  }
}
