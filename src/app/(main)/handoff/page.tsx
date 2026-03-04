"use client";

import { useEffect, useState, useCallback } from "react";
import { useShift } from "@/hooks/use-shift";
import { ESIBadge } from "@/components/esi-badge";
import { AudioPlayer } from "@/components/audio-player";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowRightLeft,
  Loader2,
  Copy,
  Printer,
  Volume2,
  CheckCircle2,
  AlertCircle,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Patient, Nurse, ESILevel } from "@/types";

interface HandoffBrief {
  patients: Array<{
    patientId: string;
    room: string;
    illnessSeverity: string;
    patientSummary: string;
    actionList: string[];
    situationAwareness: string;
    sbarNarrative: string;
  }>;
  overallBrief: string;
}

export default function HandoffPage() {
  const { shift, hasActiveShift } = useShift();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toNurseId, setToNurseId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [brief, setBrief] = useState<HandoffBrief | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [logging, setLogging] = useState(false);
  const [synthesisChecks, setSynthesisChecks] = useState<Set<string>>(new Set());

  const fetchData = useCallback(async () => {
    if (!shift) {
      setLoading(false);
      return;
    }
    try {
      const [patientsRes, supabase] = await Promise.all([
        fetch(`/api/patients?shiftId=${shift.id}&status=active`),
        Promise.resolve(createClient()),
      ]);
      if (patientsRes.ok) {
        const data = await patientsRes.json();
        setPatients(data);
        setSelectedIds(new Set(data.map((p: Patient) => p.id)));
      }
      const { data: nursesData } = await supabase.from("nurses").select("*");
      setNurses(nursesData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [shift]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const togglePatient = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleGenerate = async () => {
    if (!shift || selectedIds.size === 0) return;
    setGenerating(true);
    setBrief(null);
    setAudioUrl(null);
    try {
      const res = await fetch("/api/handoff/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: shift.id,
          patientIds: Array.from(selectedIds),
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBrief(data);
      toast.success("Handoff brief generated");
    } catch {
      toast.error("Failed to generate brief");
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateAudio = async () => {
    if (!brief) return;
    setGeneratingAudio(true);
    try {
      const fullText = brief.overallBrief ||
        brief.patients.map((p) => p.sbarNarrative).join("\n\n");
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fullText }),
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch {
      toast.error("Failed to generate audio");
    } finally {
      setGeneratingAudio(false);
    }
  };

  const handleCopy = () => {
    if (!brief) return;
    const text =
      brief.overallBrief ||
      brief.patients.map((p) => `${p.room}: ${p.sbarNarrative}`).join("\n\n");
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const handleCompleteHandoff = async () => {
    if (!shift || !brief) return;
    setLogging(true);
    try {
      const fullText = brief.overallBrief ||
        brief.patients.map((p) => p.sbarNarrative).join("\n\n");
      const res = await fetch("/api/handoff/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: shift.id,
          toNurseId: toNurseId || null,
          patientIds: Array.from(selectedIds),
          handoffText: fullText,
          audioUrl: audioUrl || null,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Handoff logged successfully");
    } catch {
      toast.error("Failed to log handoff");
    } finally {
      setLogging(false);
    }
  };

  const toggleSynthesisCheck = (id: string) => {
    setSynthesisChecks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!hasActiveShift) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-4">
        <AlertCircle className="h-10 w-10 text-muted-foreground mb-3" />
        <h2 className="text-base font-medium mb-1">No Active Shift</h2>
        <p className="text-sm text-muted-foreground">Start a shift from the dashboard first.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Shift Handoff</h1>
        <p className="text-sm text-muted-foreground">
          Select patients and generate an I-PASS/SBAR handoff brief
        </p>
      </div>

      {/* Patient Selection */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : patients.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No active patients in this shift.
        </p>
      ) : (
        <div className="space-y-2">
          {patients.map((patient) => {
            const card = patient.card_data as Record<string, unknown> | null;
            const esiLevel = (patient.esi_level || 5) as ESILevel;
            return (
              <div
                key={patient.id}
                className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => togglePatient(patient.id)}
              >
                <Checkbox
                  checked={selectedIds.has(patient.id)}
                  onCheckedChange={() => togglePatient(patient.id)}
                />
                <ESIBadge level={esiLevel} size="sm" showLabel={false} />
                {patient.room && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {patient.room}
                  </span>
                )}
                <span className="text-sm truncate flex-1">
                  {patient.chief_complaint || (card as { chiefComplaint?: string })?.chiefComplaint || "—"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Receiving Nurse */}
      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">Receiving Nurse (optional)</label>
        <Select value={toNurseId} onValueChange={setToNurseId}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Select receiving nurse..." />
          </SelectTrigger>
          <SelectContent>
            {nurses.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.full_name || n.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Generate Button */}
      <Button
        onClick={handleGenerate}
        disabled={generating || selectedIds.size === 0}
        className="w-full"
        size="lg"
      >
        {generating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Generating Brief...
          </>
        ) : (
          <>
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            Generate Handoff Brief ({selectedIds.size} patients)
          </>
        )}
      </Button>

      {/* Generated Brief */}
      {brief && (
        <div className="space-y-4">
          <Separator />

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateAudio}
              disabled={generatingAudio}
            >
              {generatingAudio ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Volume2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              {generatingAudio ? "Generating Audio..." : "Listen to Brief"}
            </Button>
          </div>

          {/* Audio Player */}
          {audioUrl && <AudioPlayer src={audioUrl} />}

          {/* Per-patient Briefs */}
          <div className="space-y-4 print:space-y-6">
            {brief.patients.map((pb) => (
              <Card key={pb.patientId} className="border border-border/60 print:break-inside-avoid">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    Room {pb.room}
                    <span className="ml-auto text-xs font-normal text-muted-foreground capitalize">
                      {pb.illnessSeverity}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                      Summary
                    </p>
                    <p>{pb.patientSummary}</p>
                  </div>
                  {pb.actionList.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                        Action Items
                      </p>
                      <ul className="space-y-1">
                        {pb.actionList.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                      Watch For
                    </p>
                    <p>{pb.situationAwareness}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-0.5">
                      SBAR Narrative
                    </p>
                    <p className="leading-relaxed">{pb.sbarNarrative}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Synthesis Checklist */}
          <Card className="border border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                Synthesis Confirmation (I-PASS)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { id: "reviewed", label: "Reviewed all patient summaries" },
                { id: "actions", label: "Confirmed pending action items" },
                { id: "escalations", label: "Understood escalation triggers" },
                { id: "questions", label: "Asked clarifying questions" },
              ].map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <Checkbox
                    id={item.id}
                    checked={synthesisChecks.has(item.id)}
                    onCheckedChange={() => toggleSynthesisCheck(item.id)}
                  />
                  <label htmlFor={item.id} className="text-sm cursor-pointer">
                    {item.label}
                  </label>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Complete Handoff */}
          <Button
            onClick={handleCompleteHandoff}
            disabled={logging}
            className="w-full"
            size="lg"
          >
            {logging ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Logging Handoff...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Complete Handoff
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
