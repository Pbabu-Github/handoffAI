export interface MedicationEntry {
  name: string;
  dose: string;
  route: string; // IV, PO, SQ, IM, etc.
  time: string;
  administeredBy: string;
  interactionFlag?: string;
}

export interface PendingAction {
  type: "lab" | "imaging" | "consult" | "procedure" | "other";
  description: string;
  orderedAt?: string;
  status: "pending" | "resulted" | "cancelled";
}

export interface SBAR {
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}

export interface IPASS {
  illnessSeverity: "stable" | "watcher" | "unstable";
  patientSummary: string;
  actionList: string[];
  situationAwareness: string;
  contingencyPlan: string;
}

export interface EscalationAlert {
  active: boolean;
  message: string;
  severity: "low" | "medium" | "critical";
}

export type ESILevel = 1 | 2 | 3 | 4 | 5;

export interface PatientCard {
  id: string;
  patientName: string;
  room: string;
  age: number;
  chiefComplaint: string;
  esiLevel: ESILevel;
  esiRationale: string;
  escalationAlert: EscalationAlert;
  medications: MedicationEntry[];
  pendingActions: PendingAction[];
  sbar: SBAR;
  ipass: IPASS;
  nurseNarrative: string;
  rawInput: string;
  createdAt: string;
  updatedAt: string;
  nurseId: string;
  shiftId: string;
  status: "active" | "discharged" | "transferred";
}

export interface Nurse {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
  created_at: string;
}

export interface Shift {
  id: string;
  nurse_id: string;
  started_at: string;
  ended_at: string | null;
  unit: string;
  created_at: string;
  nurse?: Nurse;
}

export interface Patient {
  id: string;
  shift_id: string;
  patient_name: string | null;
  room: string | null;
  age: number | null;
  chief_complaint: string | null;
  raw_input: string | null;
  card_data: PatientCard | null;
  esi_level: number | null;
  escalation_active: boolean;
  status: "active" | "discharged" | "transferred";
  created_at: string;
  updated_at: string;
}

export interface PatientUpdate {
  id: string;
  patient_id: string;
  nurse_id: string | null;
  raw_input: string | null;
  card_data: PatientCard | null;
  created_at: string;
  nurse?: Nurse;
}

export interface HandoffLog {
  id: string;
  shift_id: string;
  from_nurse_id: string | null;
  to_nurse_id: string | null;
  patient_ids: string[];
  handoff_text: string | null;
  audio_url: string | null;
  synthesis_confirmed: boolean;
  created_at: string;
  from_nurse?: Nurse;
  to_nurse?: Nurse;
}

export const ESI_CONFIG: Record<ESILevel, { label: string; color: string; textColor: string }> = {
  1: { label: "IMMEDIATE", color: "bg-red-600", textColor: "text-white" },
  2: { label: "EMERGENT", color: "bg-orange-500", textColor: "text-white" },
  3: { label: "URGENT", color: "bg-yellow-400", textColor: "text-black" },
  4: { label: "LESS URGENT", color: "bg-green-500", textColor: "text-white" },
  5: { label: "NON URGENT", color: "bg-blue-400", textColor: "text-white" },
};
