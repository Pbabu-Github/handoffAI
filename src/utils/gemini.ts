import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const EXTRACTION_SYSTEM_PROMPT = `You are a clinical documentation assistant for emergency medicine.
A nurse will describe a patient encounter in natural language (voice transcript or typed note).
Extract ALL clinical information and return ONLY valid JSON matching the schema below.

ESI Triage Levels:
1 - Requires immediate life-saving intervention (cardiac arrest, intubation, severe trauma)
2 - High risk, confused, lethargy, disorientation, severe pain/distress, or vital sign instability
3 - Stable but requires 2+ resources (labs AND imaging, IV meds AND consult, etc.)
4 - Stable, requires 1 resource (single lab, single imaging, simple procedure)
5 - Stable, no resources needed (prescription refill, simple wound check)

Escalation flags to watch for:
- STEMI indicators (ST elevation, chest pain with diaphoresis, troponin elevation)
- Sepsis/SIRS criteria (temp >38.3 or <36, HR >90, RR >20, WBC >12k or <4k, lactate >2)
- Stroke symptoms (facial droop, arm weakness, speech difficulty — FAST)
- Respiratory compromise (SpO2 <92%, respiratory distress, intubation needed)
- Altered mental status with no clear cause
- Hemodynamic instability (SBP <90, MAP <65)

I-PASS Framework:
- illnessSeverity: classify as "stable", "watcher" (could deteriorate), or "unstable"
- patientSummary: concise clinical summary
- actionList: specific to-do items with ownership
- situationAwareness: what to watch for, "if X happens then Y"
- contingencyPlan: backup plan if patient deteriorates

SBAR Framework:
- situation: one-line current status
- background: relevant history and context
- assessment: clinical assessment and working diagnosis
- recommendation: what needs to happen next

Rules:
- Extract the patient's name if mentioned (first name, last name, or both). If no name is given, use "Unknown Patient".
- Extract medications with dose, route, and time when mentioned
- Flag potential drug interactions
- Identify all pending labs, imaging, consults, procedures
- Generate a cleaned-up nurse narrative from the raw input
- Always return valid JSON with no markdown wrapping
- If information is not mentioned, use reasonable defaults or empty values
- Infer ESI level from the clinical picture described`;

const patientCardSchema = {
  type: "object" as const,
  properties: {
    patientName: { type: "string" as const },
    room: { type: "string" as const },
    age: { type: "number" as const },
    chiefComplaint: { type: "string" as const },
    esiLevel: { type: "number" as const },
    esiRationale: { type: "string" as const },
    escalationAlert: {
      type: "object" as const,
      properties: {
        active: { type: "boolean" as const },
        message: { type: "string" as const },
        severity: { type: "string" as const, enum: ["low", "medium", "critical"] },
      },
      required: ["active", "message", "severity"] as const,
    },
    medications: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          name: { type: "string" as const },
          dose: { type: "string" as const },
          route: { type: "string" as const },
          time: { type: "string" as const },
          administeredBy: { type: "string" as const },
          interactionFlag: { type: "string" as const },
        },
        required: ["name", "dose", "route", "time", "administeredBy"] as const,
      },
    },
    pendingActions: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          type: { type: "string" as const, enum: ["lab", "imaging", "consult", "procedure", "other"] },
          description: { type: "string" as const },
          orderedAt: { type: "string" as const },
          status: { type: "string" as const, enum: ["pending", "resulted", "cancelled"] },
        },
        required: ["type", "description", "status"] as const,
      },
    },
    sbar: {
      type: "object" as const,
      properties: {
        situation: { type: "string" as const },
        background: { type: "string" as const },
        assessment: { type: "string" as const },
        recommendation: { type: "string" as const },
      },
      required: ["situation", "background", "assessment", "recommendation"] as const,
    },
    ipass: {
      type: "object" as const,
      properties: {
        illnessSeverity: { type: "string" as const, enum: ["stable", "watcher", "unstable"] },
        patientSummary: { type: "string" as const },
        actionList: { type: "array" as const, items: { type: "string" as const } },
        situationAwareness: { type: "string" as const },
        contingencyPlan: { type: "string" as const },
      },
      required: ["illnessSeverity", "patientSummary", "actionList", "situationAwareness", "contingencyPlan"] as const,
    },
    nurseNarrative: { type: "string" as const },
  },
  required: [
    "patientName", "room", "age", "chiefComplaint", "esiLevel", "esiRationale",
    "escalationAlert", "medications", "pendingActions", "sbar", "ipass", "nurseNarrative",
  ] as const,
};

export async function extractPatientCard(
  rawInput: string,
  existingCard?: Record<string, unknown>
) {
  const contextNote = existingCard
    ? `\n\nExisting patient card for context (merge new info into this):\n${JSON.stringify(existingCard)}`
    : "";

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `${rawInput}${contextNote}`,
    config: {
      systemInstruction: EXTRACTION_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: patientCardSchema,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Gemini returned empty response");
  return JSON.parse(text);
}

const HANDOFF_SYSTEM_PROMPT = `You are generating a shift handoff brief for an ER nurse.
For each patient, write a concise I-PASS + SBAR handoff that can be read aloud in about 30 seconds.

Structure for each patient:
1. ILLNESS SEVERITY: One word — stable, watcher, or unstable
2. PATIENT SUMMARY: Room, age, chief complaint, key findings, what was done
3. ACTION LIST: Specific pending items the incoming nurse must follow up on
4. SITUATION AWARENESS: What to watch for, triggers for escalation
5. SBAR NARRATIVE: A flowing clinical narrative covering Situation, Background, Assessment, Recommendation

Be clinical, precise, and highlight anything the incoming nurse must act on immediately.
Use clear, professional medical language suitable for verbal handoff.
Return valid JSON only, no markdown.`;

const handoffSchema = {
  type: "object" as const,
  properties: {
    patients: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          patientId: { type: "string" as const },
          room: { type: "string" as const },
          illnessSeverity: { type: "string" as const },
          patientSummary: { type: "string" as const },
          actionList: { type: "array" as const, items: { type: "string" as const } },
          situationAwareness: { type: "string" as const },
          sbarNarrative: { type: "string" as const },
        },
        required: ["patientId", "room", "illnessSeverity", "patientSummary", "actionList", "situationAwareness", "sbarNarrative"] as const,
      },
    },
    overallBrief: { type: "string" as const },
  },
  required: ["patients", "overallBrief"] as const,
};

export async function generateHandoffBrief(
  patients: Array<{ id: string; card_data: Record<string, unknown>; room: string }>
) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Generate a shift handoff brief for these patients:\n${JSON.stringify(patients)}`,
    config: {
      systemInstruction: HANDOFF_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: handoffSchema,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Gemini returned empty response");
  return JSON.parse(text);
}
