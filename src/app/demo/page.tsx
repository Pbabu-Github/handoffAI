"use client";

import { useState } from "react";
import { ESIBadge } from "@/components/esi-badge";
import { EscalationAlert } from "@/components/escalation-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  UserPlus,
  ArrowRightLeft,
  MapPin,
  Clock,
  Pill,
  ClipboardList,
  FileText,
  AlertTriangle,
  X,
  Activity,
  User,
  Mic,
} from "lucide-react";
import Link from "next/link";
import type { Patient, PatientCard, ESILevel } from "@/types";

const now = new Date().toISOString();
const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

const MOCK_PATIENTS: Patient[] = [
  {
    id: "p1",
    shift_id: "demo-shift-id",
    patient_name: "Robert Martinez",
    room: "3A",
    age: 67,
    chief_complaint: "Chest pain radiating to left arm, diaphoretic",
    raw_input: null,
    esi_level: 2,
    escalation_active: true,
    status: "active",
    created_at: ago(45),
    updated_at: ago(10),
    card_data: {
      id: "p1",
      patientName: "Robert Martinez",
      room: "3A",
      age: 67,
      chiefComplaint: "Chest pain radiating to left arm, diaphoretic",
      esiLevel: 2,
      esiRationale: "High risk chest pain with diaphoresis and radiation — possible acute coronary syndrome. Requires immediate evaluation and multiple resources.",
      escalationAlert: {
        active: true,
        message: "Possible STEMI — expedite cardiology consult and repeat 12-lead EKG",
        severity: "critical",
      },
      medications: [
        { name: "Aspirin", dose: "325mg", route: "PO", time: "14:15", administeredBy: "RN", interactionFlag: "" },
        { name: "Nitroglycerin", dose: "0.4mg", route: "SL", time: "14:20", administeredBy: "RN", interactionFlag: "" },
        { name: "Heparin", dose: "5000 units", route: "IV", time: "14:30", administeredBy: "RN", interactionFlag: "Monitor aPTT — bleeding risk with aspirin" },
      ],
      pendingActions: [
        { type: "lab" as const, description: "Troponin I — repeat in 3 hours", orderedAt: "14:10", status: "pending" as const },
        { type: "imaging" as const, description: "12-lead EKG — repeat", orderedAt: "14:35", status: "pending" as const },
        { type: "consult" as const, description: "Cardiology consult — STAT", orderedAt: "14:15", status: "pending" as const },
      ],
      sbar: {
        situation: "67yo male presenting with acute chest pain radiating to left arm with diaphoresis, onset 45 minutes ago.",
        background: "No prior cardiac history reported. BP 160/90 on arrival. EKG shows ST changes in leads II, III, aVF.",
        assessment: "Possible inferior STEMI. Currently hemodynamically stable but requires urgent cardiology evaluation.",
        recommendation: "Expedite cardiology consult. Repeat troponin in 3 hours. Continue cardiac monitoring. Prepare for potential cath lab activation.",
      },
      ipass: {
        illnessSeverity: "unstable" as const,
        patientSummary: "67yo male with acute chest pain, diaphoretic, ST changes on EKG. Given ASA, nitro, heparin. Cardiology consulted STAT.",
        actionList: [
          "Repeat troponin in 3 hours (due ~17:10)",
          "Follow up cardiology consult — STAT",
          "Repeat 12-lead EKG",
          "Monitor for hemodynamic changes",
        ],
        situationAwareness: "If troponin trends upward or ST changes worsen, activate cath lab. Watch for hypotension after nitro.",
        contingencyPlan: "If SBP drops below 90, hold nitro, bolus NS 500mL, notify cardiology immediately.",
      },
      nurseNarrative: "67 year old male arrived 45 minutes ago with chest pain radiating to his left arm. He was diaphoretic on arrival. BP was 160/90. I gave aspirin 325mg PO, nitroglycerin 0.4mg sublingual, and started heparin drip at 5000 units IV. EKG was ordered and shows ST changes. Cardiology consult was placed STAT. Waiting on repeat troponin.",
      rawInput: "",
      createdAt: ago(45),
      updatedAt: ago(10),
      nurseId: "demo-nurse-id",
      shiftId: "demo-shift-id",
      status: "active" as const,
    } as PatientCard,
  },
  {
    id: "p2",
    shift_id: "demo-shift-id",
    patient_name: "Sarah Chen",
    room: "7B",
    age: 42,
    chief_complaint: "Laceration to right forearm, controlled bleeding",
    raw_input: null,
    esi_level: 4,
    escalation_active: false,
    status: "active",
    created_at: ago(30),
    updated_at: ago(15),
    card_data: {
      id: "p2",
      patientName: "Sarah Chen",
      room: "7B",
      age: 42,
      chiefComplaint: "Laceration to right forearm, controlled bleeding",
      esiLevel: 4,
      esiRationale: "Stable patient with a simple laceration requiring one resource (wound repair). No systemic concerns.",
      escalationAlert: { active: false, message: "", severity: "low" as const },
      medications: [
        { name: "Lidocaine 1%", dose: "5mL", route: "Local infiltration", time: "15:00", administeredBy: "MD", interactionFlag: "" },
      ],
      pendingActions: [
        { type: "procedure" as const, description: "Wound repair — sutures", orderedAt: "14:50", status: "pending" as const },
        { type: "other" as const, description: "Tetanus booster — check immunization status", orderedAt: "14:50", status: "pending" as const },
      ],
      sbar: {
        situation: "42yo female with a 4cm laceration to right forearm from a kitchen knife. Bleeding controlled with pressure.",
        background: "No allergies. Last tetanus unknown. Otherwise healthy.",
        assessment: "Simple laceration, no tendon or neurovascular involvement. Needs wound repair.",
        recommendation: "Suture repair, tetanus booster if needed, wound care instructions, follow-up in 7-10 days for suture removal.",
      },
      ipass: {
        illnessSeverity: "stable" as const,
        patientSummary: "42yo female, simple forearm laceration, hemostasis achieved, awaiting sutures.",
        actionList: ["Complete suture repair", "Check tetanus status and administer booster if due"],
        situationAwareness: "Low risk. Monitor for signs of infection post-repair.",
        contingencyPlan: "If bleeding resumes or neurovascular changes noted, escalate to surgical evaluation.",
      },
      nurseNarrative: "42 year old female cut her right forearm with a kitchen knife about an hour ago. The laceration is about 4cm, clean edges, bleeding controlled with direct pressure. No numbness or weakness in the hand. She needs sutures and possibly a tetanus shot.",
      rawInput: "",
      createdAt: ago(30),
      updatedAt: ago(15),
      nurseId: "demo-nurse-id",
      shiftId: "demo-shift-id",
      status: "active" as const,
    } as PatientCard,
  },
  {
    id: "p3",
    shift_id: "demo-shift-id",
    patient_name: "Dorothy Williams",
    room: "12",
    age: 78,
    chief_complaint: "Fever 102.4, altered mental status, UTI symptoms",
    raw_input: null,
    esi_level: 2,
    escalation_active: true,
    status: "active",
    created_at: ago(90),
    updated_at: ago(5),
    card_data: {
      id: "p3",
      patientName: "Dorothy Williams",
      room: "12",
      age: 78,
      chiefComplaint: "Fever 102.4, altered mental status, UTI symptoms",
      esiLevel: 2,
      esiRationale: "Elderly patient with fever, altered mental status, and tachycardia — meets SIRS criteria, concern for urosepsis.",
      escalationAlert: {
        active: true,
        message: "Sepsis alert — meets 3/4 SIRS criteria (temp 102.4, HR 112, WBC pending). Initiate sepsis bundle.",
        severity: "critical",
      },
      medications: [
        { name: "Normal Saline", dose: "1000mL", route: "IV", time: "13:00", administeredBy: "RN", interactionFlag: "" },
        { name: "Ceftriaxone", dose: "2g", route: "IV", time: "13:15", administeredBy: "RN", interactionFlag: "" },
        { name: "Acetaminophen", dose: "1000mg", route: "PO", time: "13:20", administeredBy: "RN", interactionFlag: "" },
      ],
      pendingActions: [
        { type: "lab" as const, description: "Blood cultures x2 — drawn, awaiting results", orderedAt: "12:55", status: "pending" as const },
        { type: "lab" as const, description: "CBC, BMP, lactate, UA — resulted, lactate 3.1", orderedAt: "12:55", status: "resulted" as const },
        { type: "lab" as const, description: "Repeat lactate in 4 hours", orderedAt: "13:30", status: "pending" as const },
      ],
      sbar: {
        situation: "78yo female with fever 102.4F, altered mental status, HR 112, BP 98/60. Meets SIRS criteria.",
        background: "History of recurrent UTIs. Nursing home resident. Baseline is alert and oriented x3 per family.",
        assessment: "Likely urosepsis. Lactate elevated at 3.1. On antibiotics and IV fluids. AMS from baseline concerning.",
        recommendation: "Continue sepsis bundle. Repeat lactate in 4 hours. If BP drops below 90 systolic or lactate rises, start vasopressors and call rapid response.",
      },
      ipass: {
        illnessSeverity: "unstable" as const,
        patientSummary: "78yo nursing home resident with urosepsis — fever, AMS, tachycardia, elevated lactate 3.1. On ceftriaxone and fluids.",
        actionList: [
          "Repeat lactate at 17:30",
          "Monitor BP every 15 minutes",
          "Reassess mental status hourly",
          "Follow up blood culture results",
        ],
        situationAwareness: "Patient is borderline hypotensive at 98/60. If MAP drops below 65, will need vasopressors and ICU evaluation.",
        contingencyPlan: "If SBP < 90 or MAP < 65: start norepinephrine, call rapid response, notify attending for ICU transfer.",
      },
      nurseNarrative: "78 year old female from Sunrise Nursing Home. Family says she's usually alert and oriented but today she's confused and not making sense. Temp 102.4, heart rate 112, blood pressure 98/60. She's had UTI symptoms for 2 days per the nursing home staff. I drew blood cultures, started a liter of saline, and gave ceftriaxone 2g IV after cultures. Lactate came back at 3.1. She's on the sepsis protocol.",
      rawInput: "",
      createdAt: ago(90),
      updatedAt: ago(5),
      nurseId: "demo-nurse-id",
      shiftId: "demo-shift-id",
      status: "active" as const,
    } as PatientCard,
  },
  {
    id: "p4",
    shift_id: "demo-shift-id",
    patient_name: "James Thompson",
    room: "5",
    age: 25,
    chief_complaint: "Ankle sprain, unable to bear weight",
    raw_input: null,
    esi_level: 4,
    escalation_active: false,
    status: "active",
    created_at: ago(20),
    updated_at: ago(8),
    card_data: {
      id: "p4",
      patientName: "James Thompson",
      room: "5",
      age: 25,
      chiefComplaint: "Ankle sprain, unable to bear weight",
      esiLevel: 4,
      esiRationale: "Stable patient with isolated extremity injury requiring one resource (X-ray). No systemic concerns.",
      escalationAlert: { active: false, message: "", severity: "low" as const },
      medications: [
        { name: "Ibuprofen", dose: "600mg", route: "PO", time: "15:10", administeredBy: "RN", interactionFlag: "" },
      ],
      pendingActions: [
        { type: "imaging" as const, description: "Right ankle X-ray — 3 views", orderedAt: "15:05", status: "pending" as const },
      ],
      sbar: {
        situation: "25yo male with right ankle injury after basketball, unable to bear weight. No deformity.",
        background: "No prior injuries. No medications. Healthy otherwise.",
        assessment: "Likely ankle sprain vs. occult fracture. Ottawa ankle rules positive (unable to bear weight).",
        recommendation: "Obtain ankle X-ray. If negative, splint and discharge with orthopedic follow-up. If fracture, orthopedic consult.",
      },
      ipass: {
        illnessSeverity: "stable" as const,
        patientSummary: "25yo male, right ankle injury playing basketball, unable to bear weight, awaiting X-ray.",
        actionList: ["Follow up ankle X-ray results"],
        situationAwareness: "Low acuity. Check neurovascular status of right foot.",
        contingencyPlan: "If fracture found, consult orthopedics for management.",
      },
      nurseNarrative: "25 year old guy twisted his ankle playing basketball about 2 hours ago. He can't put weight on it. There's some swelling on the lateral side, no deformity. Good pulses and sensation in the foot. I gave him ibuprofen 600 and ordered an ankle X-ray.",
      rawInput: "",
      createdAt: ago(20),
      updatedAt: ago(8),
      nurseId: "demo-nurse-id",
      shiftId: "demo-shift-id",
      status: "active" as const,
    } as PatientCard,
  },
];

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ago`;
}

const actionTypeIcons: Record<string, string> = {
  lab: "🧪", imaging: "📷", consult: "👨‍⚕️", procedure: "🔧", other: "📋",
};

export default function DemoPage() {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  const sorted = [...MOCK_PATIENTS].sort((a, b) => (a.esi_level || 5) - (b.esi_level || 5));

  if (selectedPatient) {
    const card = selectedPatient.card_data as PatientCard;
    const esiLevel = (selectedPatient.esi_level || 5) as ESILevel;

    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedPatient(null)}
          className="-ml-2"
        >
          <X className="mr-1 h-4 w-4" />
          Back to Dashboard
        </Button>

        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          <User className="h-5 w-5 text-muted-foreground" />
          {selectedPatient.patient_name || card?.patientName || "Unknown Patient"}
        </h2>
        <div className="flex items-center gap-3 flex-wrap">
          <ESIBadge level={esiLevel} size="lg" />
          {selectedPatient.room && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              Room {selectedPatient.room}
            </span>
          )}
          {card?.age && <span className="text-sm text-muted-foreground">{card.age}yo</span>}
          <Badge variant="default" className="text-xs">{selectedPatient.status}</Badge>
        </div>

        {card?.esiRationale && (
          <p className="text-xs text-muted-foreground">{card.esiRationale}</p>
        )}

        {card?.escalationAlert?.active && (
          <EscalationAlert alert={card.escalationAlert} />
        )}

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              Chief Complaint
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{selectedPatient.chief_complaint}</p>
          </CardContent>
        </Card>

        {card?.medications && card.medications.length > 0 && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Pill className="h-4 w-4 text-muted-foreground" />
                Medications ({card.medications.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {card.medications.map((med, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{med.name} {med.dose}</p>
                      <p className="text-xs text-muted-foreground">
                        {med.route} · {med.time} · by {med.administeredBy}
                      </p>
                      {med.interactionFlag && (
                        <p className="text-xs text-orange-600 dark:text-orange-400 mt-0.5">
                          ⚠ {med.interactionFlag}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {card?.pendingActions && card.pendingActions.length > 0 && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                Pending Actions ({card.pendingActions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {card.pendingActions.map((action, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span>{actionTypeIcons[action.type] || "📋"}</span>
                    <span className="flex-1">{action.description}</span>
                    <Badge
                      variant={action.status === "pending" ? "outline" : action.status === "resulted" ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {action.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Accordion type="multiple" defaultValue={["sbar", "ipass"]} className="space-y-2">
          {card?.sbar && (
            <AccordionItem value="sbar" className="border border-border/60 rounded-xl px-4">
              <AccordionTrigger className="text-sm font-medium py-3">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  SBAR
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {(["situation", "background", "assessment", "recommendation"] as const).map((key) => (
                  <div key={key}>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">{key}</p>
                    <p className="text-sm">{card.sbar[key]}</p>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}
          {card?.ipass && (
            <AccordionItem value="ipass" className="border border-border/60 rounded-xl px-4">
              <AccordionTrigger className="text-sm font-medium py-3">
                <span className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-muted-foreground" />
                  I-PASS
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Illness Severity</p>
                  <Badge variant={card.ipass.illnessSeverity === "unstable" ? "destructive" : card.ipass.illnessSeverity === "watcher" ? "outline" : "secondary"}>
                    {card.ipass.illnessSeverity}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Patient Summary</p>
                  <p className="text-sm">{card.ipass.patientSummary}</p>
                </div>
                {card.ipass.actionList.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Action List</p>
                    <ul className="text-sm space-y-1">
                      {card.ipass.actionList.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Situation Awareness</p>
                  <p className="text-sm">{card.ipass.situationAwareness}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Contingency Plan</p>
                  <p className="text-sm">{card.ipass.contingencyPlan}</p>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>

        {card?.nurseNarrative && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Nurse Narrative</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">{card.nurseNarrative}</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {sorted.length} active patients — demo data
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" asChild>
            <Link href="/demo/new-patient">
              <Mic className="mr-2 h-4 w-4" />
              Try Recording
            </Link>
          </Button>
          <Button variant="outline" size="sm" disabled>
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            Handoff
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((patient) => {
          const card = patient.card_data as PatientCard | null;
          const esiLevel = (patient.esi_level || 5) as ESILevel;
          return (
            <Card
              key={patient.id}
              className="group cursor-pointer border border-border/60 transition-all hover:border-border hover:bg-muted/30"
              onClick={() => setSelectedPatient(patient)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ESIBadge level={esiLevel} size="sm" />
                    {patient.room && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {patient.room}
                      </span>
                    )}
                  </div>
                  <Badge variant="default" className="shrink-0 text-[10px] px-1.5">
                    {patient.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {card?.escalationAlert?.active && (
                  <EscalationAlert alert={card.escalationAlert} />
                )}
                <div>
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {patient.patient_name || card?.patientName || "Unknown Patient"}
                    {card?.age && (
                      <span className="text-muted-foreground font-normal">, {card.age}yo</span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                    {patient.chief_complaint || "No chief complaint"}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground/70">
                  <Clock className="h-3 w-3" />
                  {timeAgo(patient.updated_at)}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Sample Handoff Preview */}
      <Separator />
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Sample Handoff Brief</h2>
          <p className="text-sm text-muted-foreground">
            This is what a generated I-PASS/SBAR handoff looks like
          </p>
        </div>

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Room 3A
              <span className="ml-auto text-xs font-normal text-muted-foreground">unstable</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Summary</p>
              <p>67yo male with acute chest pain, diaphoretic, ST changes on EKG. Given ASA, nitro, heparin. Cardiology consulted STAT.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Action Items</p>
              <ul className="space-y-1">
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Repeat troponin in 3 hours</li>
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Follow up cardiology consult</li>
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Repeat 12-lead EKG</li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Watch For</p>
              <p>If troponin trends upward or ST changes worsen, activate cath lab. Watch for hypotension after nitro.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">SBAR Narrative</p>
              <p className="leading-relaxed">67yo male presenting with acute chest pain radiating to left arm with diaphoresis. BP 160/90. EKG shows ST changes in inferior leads. Given ASA 325, nitro SL, heparin IV. Cardiology consulted STAT. Repeat troponin due in 3 hours. If hemodynamics deteriorate or ST changes progress, activate cath lab.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Room 12
              <span className="ml-auto text-xs font-normal text-muted-foreground">unstable</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Summary</p>
              <p>78yo nursing home resident with urosepsis. Fever 102.4, AMS, HR 112, lactate 3.1. On ceftriaxone and IV fluids.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Action Items</p>
              <ul className="space-y-1">
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Repeat lactate at 17:30</li>
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Monitor BP every 15 minutes</li>
                <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />Follow up blood culture results</li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Watch For</p>
              <p>Borderline hypotensive at 98/60. If MAP drops below 65, start vasopressors and call rapid response for ICU transfer.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="text-center py-6">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-xl bg-primary mb-3">
          <Activity className="h-6 w-6 text-primary-foreground" />
        </div>
        <p className="text-sm font-medium mb-1">Ready to try with real data?</p>
        <p className="text-xs text-muted-foreground mb-3">Sign in with Google to start your shift</p>
        <Button asChild size="sm">
          <a href="/login">Sign In</a>
        </Button>
      </div>
    </div>
  );
}
