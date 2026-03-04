"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { AudioPlayer } from "@/components/audio-player";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Clock,
  Users,
  ArrowRightLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { Shift, Patient, HandoffLog } from "@/types";

interface ShiftHistory {
  shifts: Shift[];
  patients: Patient[];
  handoffs: HandoffLog[];
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function duration(start: string, end: string | null) {
  const ms = (end ? new Date(end).getTime() : Date.now()) - new Date(start).getTime();
  const hours = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  return `${hours}h ${mins}m`;
}

export default function ShiftsPage() {
  const [data, setData] = useState<ShiftHistory | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("/api/shift/history");
        if (res.ok) {
          setData(await res.json());
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  const shifts = data?.shifts || [];
  const patients = data?.patients || [];
  const handoffs = data?.handoffs || [];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Shift History</h1>
        <p className="text-sm text-muted-foreground">
          {shifts.length} shift{shifts.length !== 1 ? "s" : ""} on record
        </p>
      </div>

      {shifts.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">
          No shifts recorded yet.
        </p>
      ) : (
        <Accordion type="single" collapsible className="space-y-2">
          {shifts.map((shift) => {
            const shiftPatients = patients.filter((p) => p.shift_id === shift.id);
            const shiftHandoffs = handoffs.filter((h) => h.shift_id === shift.id);
            const isActive = !shift.ended_at;

            return (
              <AccordionItem
                key={shift.id}
                value={shift.id}
                className="border border-border/60 rounded-xl px-4"
              >
                <AccordionTrigger className="py-3">
                  <div className="flex items-center gap-3 text-left">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {formatDate(shift.started_at)}
                        </span>
                        <Badge variant={isActive ? "default" : "secondary"} className="text-[10px]">
                          {isActive ? "Active" : "Ended"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(shift.started_at)}
                          {shift.ended_at && ` – ${formatTime(shift.ended_at)}`}
                          {" · "}
                          {duration(shift.started_at, shift.ended_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {shiftPatients.length} patients
                        </span>
                        {shift.unit && <span>{shift.unit}</span>}
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4 space-y-4">
                  {/* Patients */}
                  {shiftPatients.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                        Patients
                      </h4>
                      <div className="space-y-1.5">
                        {shiftPatients.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-2 text-sm"
                          >
                            <Badge
                              variant={p.status === "active" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {p.status}
                            </Badge>
                            <span className="text-muted-foreground">
                              {p.room && `Rm ${p.room} · `}
                            </span>
                            <span className="truncate">
                              {p.chief_complaint || "—"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Handoffs */}
                  {shiftHandoffs.length > 0 && (
                    <>
                      <Separator />
                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                          Handoffs
                        </h4>
                        {shiftHandoffs.map((h) => (
                          <Card key={h.id} className="border border-border/40">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-xs font-medium flex items-center gap-2">
                                <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
                                {h.from_nurse?.full_name || "You"}
                                {" → "}
                                {h.to_nurse?.full_name || "Unknown"}
                                <span className="ml-auto text-[10px] text-muted-foreground font-normal">
                                  {formatTime(h.created_at)}
                                </span>
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                              <p className="text-xs text-muted-foreground">
                                {h.patient_ids?.length || 0} patient{(h.patient_ids?.length || 0) !== 1 ? "s" : ""} included
                              </p>
                              <div className="flex items-center gap-1 text-xs">
                                {h.synthesis_confirmed ? (
                                  <span className="flex items-center gap-1 text-green-600">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Synthesis confirmed
                                  </span>
                                ) : (
                                  <span className="flex items-center gap-1 text-muted-foreground">
                                    <XCircle className="h-3 w-3" />
                                    Synthesis not confirmed
                                  </span>
                                )}
                              </div>
                              {h.audio_url && (
                                <AudioPlayer src={h.audio_url} />
                              )}
                              {h.handoff_text && (
                                <details className="text-xs">
                                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                                    View full brief
                                  </summary>
                                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                                    {h.handoff_text}
                                  </p>
                                </details>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}
