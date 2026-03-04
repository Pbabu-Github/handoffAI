import { NextRequest, NextResponse } from "next/server";
import { extractPatientCard } from "@/utils/gemini";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, rawInput, text } = body;

    if (action === "extract" || text) {
      const input = rawInput || text;
      if (!input) {
        return NextResponse.json({ error: "rawInput is required" }, { status: 400 });
      }
      const card = await extractPatientCard(input);
      return NextResponse.json(card);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Gemini route error:", error);
    return NextResponse.json(
      { error: "Failed to process with Gemini" },
      { status: 500 }
    );
  }
}
