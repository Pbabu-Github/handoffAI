import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const shiftId = searchParams.get("shiftId");

    let query = supabase
      .from("patients")
      .select("*, shifts!inner(nurse_id)")
      .eq("shifts.nurse_id", user.id)
      .order("esi_level", { ascending: true })
      .order("updated_at", { ascending: false });

    if (shiftId) {
      query = query.eq("shift_id", shiftId);
    }

    const statusFilter = searchParams.get("status");
    if (statusFilter) {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Error fetching patients:", error);
    return NextResponse.json({ error: "Failed to fetch patients" }, { status: 500 });
  }
}
