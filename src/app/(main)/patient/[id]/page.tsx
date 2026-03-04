"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { ESIBadge } from "@/components/esi-badge";
import { EscalationAlert } from "@/components/escalation-alert";
import { MicButton } from "@/components/mic-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  MapPin,
  Clock,
  Pill,
  ClipboardList,
  FileText,
  MessageSquare,
  Loader2,
  ArrowLeft,
  Send,
  LogOut,
  ArrowRightLeft,
  AlertTriangle,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type { Patient, PatientCard, PatientUpdate, ESILevel } from "@/types";

const actionTypeIcons: Record<string, string> = {
  lab: "🧪",
  imaging: "📷",
  consult: "👨‍⚕️",
  procedure: "🔧",
  other: "📋",
};

export default function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [updates, setUpdates] = useState<PatientUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpdate, setShowUpdate] = useState(false);
  const [updateText, setUpdateText] = useState("");
  const [updating, setUpdating] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const {
    isListening,
    transcript,
    isSupported,
    toggleListening,
    setTranscript,
  } = useSpeechRecognition();

  useEffect(() => {
    const fetchPatient = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("patients")
        .select("*")
        .eq("id", id)
        .single();
      setPatient(data);

      const { data: updatesData } = await supabase
        .from("patient_updates")
        .select("*, nurse:nurses(*)")
        .eq("patient_id", id)
        .order("created_at", { ascending: false });
      setUpdates(updatesData || []);
      setLoading(false);
    };
    fetchPatient();
  }, [id]);

  const handleUpdate = async () => {
    const text = (isListening ? transcript : updateText).trim();
    if (!text || !patient) return;

    setUpdating(true);
    try {
      const res = await fetch("/api/patient/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id, rawInput: text }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setPatient(updated);
      setShowUpdate(false);
      setUpdateText("");
      toast.success("Patient updated");
      // Refresh updates
      const supabase = createClient();
      const { data: updatesData } = await supabase
        .from("patient_updates")
        .select("*, nurse:nurses(*)")
        .eq("patient_id", id)
        .order("created_at", { ascending: false });
      setUpdates(updatesData || []);
    } catch {
      toast.error("Failed to update patient");
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!patient) return;
    setStatusUpdating(true);
    try {
      const res = await fetch("/api/patient/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id, status }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setPatient(updated);
      toast.success(`Patient ${status}`);
    } catch {
      toast.error("Failed to update status");
    } finally {
      setStatusUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground mb-4">Patient not found</p>
        <Button variant="outline" size="sm" onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const card: PatientCard | null = patient.card_data as PatientCard | null;
  const esiLevel = (patient.esi_level || card?.esiLevel || 5) as ESILevel;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
      {/* Back + Actions */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/dashboard")}
          className="-ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          {patient.status === "active" && (
            <>
              <Button size="sm" onClick={() => setShowUpdate(true)}>
                <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                Update
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("discharged")}
                disabled={statusUpdating}
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5" />
                Discharge
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("transferred")}
                disabled={statusUpdating}
              >
                <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" />
                Transfer
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Header Card */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          <User className="h-5 w-5 text-muted-foreground" />
          {patient.patient_name || card?.patientName || "Unknown Patient"}
        </h2>
        <div className="flex items-center gap-3 flex-wrap">
          <ESIBadge level={esiLevel} size="lg" />
          {patient.room && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              Room {patient.room}
            </span>
          )}
          {card?.age && (
            <span className="text-sm text-muted-foreground">{card.age}yo</span>
          )}
          <Badge
            variant={patient.status === "active" ? "default" : "secondary"}
            className="text-xs"
          >
            {patient.status}
          </Badge>
        </div>
        {card?.esiRationale && (
          <p className="text-xs text-muted-foreground">{card.esiRationale}</p>
        )}
      </div>

      {/* Escalation Alert */}
      {card?.escalationAlert?.active && (
        <EscalationAlert alert={card.escalationAlert} />
      )}

      {/* Chief Complaint */}
      <Card className="border border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            Chief Complaint
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{patient.chief_complaint || card?.chiefComplaint || "—"}</p>
        </CardContent>
      </Card>

      {/* Medications */}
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
                    <p className="text-sm font-medium">
                      {med.name} {med.dose}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {med.route} · {med.time}
                      {med.administeredBy && ` · by ${med.administeredBy}`}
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

      {/* Pending Actions */}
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
                    variant={
                      action.status === "pending"
                        ? "outline"
                        : action.status === "resulted"
                          ? "default"
                          : "secondary"
                    }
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

      {/* SBAR + IPASS Accordions */}
      <Accordion type="multiple" defaultValue={["sbar"]} className="space-y-2">
        {card?.sbar && (
          <AccordionItem value="sbar" className="border border-border/60 rounded-xl px-4">
            <AccordionTrigger className="text-sm font-medium py-3">
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                SBAR
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4 space-y-3">
              {(["situation", "background", "assessment", "recommendation"] as const).map(
                (key) => (
                  <div key={key}>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                      {key}
                    </p>
                    <p className="text-sm">{card.sbar[key]}</p>
                  </div>
                )
              )}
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
                <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                  Illness Severity
                </p>
                <Badge
                  variant={
                    card.ipass.illnessSeverity === "unstable"
                      ? "destructive"
                      : card.ipass.illnessSeverity === "watcher"
                        ? "outline"
                        : "secondary"
                  }
                >
                  {card.ipass.illnessSeverity}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                  Patient Summary
                </p>
                <p className="text-sm">{card.ipass.patientSummary}</p>
              </div>
              {card.ipass.actionList?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                    Action List
                  </p>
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
                <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                  Situation Awareness
                </p>
                <p className="text-sm">{card.ipass.situationAwareness}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                  Contingency Plan
                </p>
                <p className="text-sm">{card.ipass.contingencyPlan}</p>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>

      {/* Nurse Narrative */}
      {card?.nurseNarrative && (
        <Card className="border border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Nurse Narrative</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {card.nurseNarrative}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Update History */}
      {updates.length > 0 && (
        <>
          <Separator />
          <div className="space-y-3">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Update History
            </h3>
            <div className="space-y-3">
              {updates.map((update) => (
                <div
                  key={update.id}
                  className="flex items-start gap-3 text-sm"
                >
                  <div className="mt-1.5 h-2 w-2 rounded-full bg-border shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {new Date(update.created_at).toLocaleString()}
                      {update.nurse && ` · ${update.nurse.full_name}`}
                    </p>
                    <p className="text-sm mt-0.5">{update.raw_input}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Update Dialog */}
      <Dialog open={showUpdate} onOpenChange={setShowUpdate}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Update Patient</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Textarea
              placeholder="Describe what's new with this patient..."
              value={isListening ? transcript : updateText}
              onChange={(e) => {
                if (!isListening) setUpdateText(e.target.value);
              }}
              rows={4}
              className="resize-none text-sm"
            />
            <div className="flex items-center gap-3">
              {isSupported && (
                <MicButton
                  isListening={isListening}
                  onClick={() => {
                    if (!isListening && updateText) setTranscript(updateText);
                    toggleListening();
                    if (isListening && transcript) setUpdateText(transcript);
                  }}
                  className="h-10 w-10"
                />
              )}
              {isListening && (
                <span className="text-xs text-red-500 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  Listening...
                </span>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleUpdate}
              disabled={updating || !(isListening ? transcript : updateText).trim()}
            >
              {updating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Update
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
