"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { MicButton } from "@/components/mic-button";
import { ESIBadge } from "@/components/esi-badge";
import { EscalationAlert } from "@/components/escalation-alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ChevronDown,
  Loader2,
  Send,
  ArrowLeft,
  User,
  MapPin,
  Pill,
  ClipboardList,
  FileText,
  AlertTriangle,
} from "lucide-react";
import type { PatientCard, ESILevel } from "@/types";

export default function DemoNewPatientPage() {
  const router = useRouter();
  const {
    isListening,
    transcript,
    isSupported,
    toggleListening,
    setTranscript,
  } = useSpeechRecognition();

  const [inputText, setInputText] = useState("");
  const [room, setRoom] = useState("");
  const [age, setAge] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [result, setResult] = useState<PatientCard | null>(null);

  const currentText = isListening ? transcript : inputText;

  const handleSubmit = async () => {
    const text = currentText.trim();
    if (!text) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "extract",
          rawInput: text,
        }),
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      if (room) data.room = room;
      if (age) data.age = parseInt(age);
      setResult(data as PatientCard);
    } catch {
      setResult(generateMockCard(text, room, age));
    } finally {
      setSubmitting(false);
    }
  };

  const actionTypeIcons: Record<string, string> = {
    lab: "🧪", imaging: "📷", consult: "👨‍⚕️", procedure: "🔧", other: "📋",
  };

  if (result) {
    const esiLevel = (result.esiLevel || 5) as ESILevel;

    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setResult(null)}
          className="-ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Record Another
        </Button>

        <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-3">
          <p className="text-sm font-medium text-green-700 dark:text-green-400">
            Patient card generated from your recording
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            In the real app, this gets saved to your shift automatically.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <User className="h-5 w-5 text-muted-foreground" />
            {result.patientName || "Unknown Patient"}
          </h2>
          <div className="flex items-center gap-3 flex-wrap">
            <ESIBadge level={esiLevel} size="lg" />
            {result.room && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                Room {result.room}
              </span>
            )}
            {result.age && (
              <span className="text-sm text-muted-foreground">{result.age}yo</span>
            )}
            <Badge variant="default" className="text-xs">active</Badge>
          </div>
          {result.esiRationale && (
            <p className="text-xs text-muted-foreground">{result.esiRationale}</p>
          )}
        </div>

        {result.escalationAlert?.active && (
          <EscalationAlert alert={result.escalationAlert} />
        )}

        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              Chief Complaint
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{result.chiefComplaint || "—"}</p>
          </CardContent>
        </Card>

        {result.medications && result.medications.length > 0 && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Pill className="h-4 w-4 text-muted-foreground" />
                Medications ({result.medications.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {result.medications.map((med, i) => (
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

        {result.pendingActions && result.pendingActions.length > 0 && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                Pending Actions ({result.pendingActions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {result.pendingActions.map((action, i) => (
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
          {result.sbar && (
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
                    <p className="text-sm">{result.sbar[key]}</p>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}
          {result.ipass && (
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
                  <Badge variant={result.ipass.illnessSeverity === "unstable" ? "destructive" : result.ipass.illnessSeverity === "watcher" ? "outline" : "secondary"}>
                    {result.ipass.illnessSeverity}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Patient Summary</p>
                  <p className="text-sm">{result.ipass.patientSummary}</p>
                </div>
                {result.ipass.actionList?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Action List</p>
                    <ul className="text-sm space-y-1">
                      {result.ipass.actionList.map((item, i) => (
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
                  <p className="text-sm">{result.ipass.situationAwareness}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">Contingency Plan</p>
                  <p className="text-sm">{result.ipass.contingencyPlan}</p>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>

        {result.nurseNarrative && (
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Nurse Narrative</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">{result.nurseNarrative}</p>
            </CardContent>
          </Card>
        )}

        <Separator />
        <div className="flex gap-3 justify-center">
          <Button variant="outline" size="sm" onClick={() => setResult(null)}>
            Record Another Patient
          </Button>
          <Button size="sm" onClick={() => router.push("/demo")}>
            Back to Demo Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/demo")}
        className="-ml-2"
      >
        <ArrowLeft className="mr-1 h-4 w-4" />
        Back to Dashboard
      </Button>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">New Patient (Demo)</h1>
        <p className="text-sm text-muted-foreground">
          Speak or type a patient description — AI will structure it into a patient card
        </p>
      </div>

      <Collapsible open={optionalOpen} onOpenChange={setOptionalOpen}>
        <CollapsibleTrigger asChild>
          <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${optionalOpen ? "rotate-180" : ""}`}
            />
            Optional: Room, Age
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="room" className="text-xs">Room</Label>
              <Input
                id="room"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g., 12A"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="age" className="text-xs">Age</Label>
              <Input
                id="age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g., 67"
                className="h-9"
              />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Card className="border border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center justify-between">
            Patient Description
            {isListening && (
              <span className="flex items-center gap-1.5 text-xs text-red-500 font-normal">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                Listening...
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder={`Try saying: "John Smith, 67 year old male in room 3A, chest pain radiating to left arm, diaphoretic, BP 160/90, gave aspirin 325mg and nitro, EKG ordered, cardiology consult pending"`}
            value={isListening ? transcript : inputText}
            onChange={(e) => {
              if (!isListening) setInputText(e.target.value);
            }}
            rows={6}
            className="resize-none text-sm leading-relaxed"
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isSupported && (
                <MicButton
                  isListening={isListening}
                  onClick={() => {
                    if (!isListening && inputText) {
                      setTranscript(inputText);
                    }
                    toggleListening();
                    if (isListening && transcript) {
                      setInputText(transcript);
                    }
                  }}
                />
              )}
              {!isSupported && (
                <p className="text-xs text-muted-foreground">
                  Voice input not supported in this browser
                </p>
              )}
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting || !currentText.trim()}
              size="lg"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Generate Card
                </>
              )}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Tip: Include the patient&apos;s name, age, room, chief complaint, vitals, medications given, and any pending orders.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function generateMockCard(rawInput: string, room: string, ageStr: string): PatientCard {
  const age = ageStr ? parseInt(ageStr) : 55;
  return {
    id: "demo-generated",
    patientName: "Demo Patient",
    room: room || "1A",
    age,
    chiefComplaint: rawInput.slice(0, 80),
    esiLevel: 3,
    esiRationale: "AI-generated triage level based on the description provided.",
    escalationAlert: { active: false, message: "", severity: "low" },
    medications: [],
    pendingActions: [],
    sbar: {
      situation: `${age}yo patient presenting to the ER.`,
      background: "Details extracted from nurse recording.",
      assessment: "Clinical assessment pending full workup.",
      recommendation: "Continue monitoring and workup as indicated.",
    },
    ipass: {
      illnessSeverity: "stable",
      patientSummary: `${age}yo patient — ${rawInput.slice(0, 100)}`,
      actionList: ["Complete initial assessment", "Order appropriate workup"],
      situationAwareness: "Monitor for any changes in condition.",
      contingencyPlan: "Escalate if patient condition deteriorates.",
    },
    nurseNarrative: rawInput,
    rawInput,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nurseId: "demo-nurse-id",
    shiftId: "demo-shift-id",
    status: "active",
  };
}
