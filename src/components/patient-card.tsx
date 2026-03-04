"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ESIBadge } from "@/components/esi-badge";
import { EscalationAlert } from "@/components/escalation-alert";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, User } from "lucide-react";
import type { Patient, ESILevel } from "@/types";
import Link from "next/link";

interface PatientCardProps {
  patient: Patient;
  className?: string;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function PatientCard({ patient, className }: PatientCardProps) {
  const card = patient.card_data;
  const esiLevel = (patient.esi_level || card?.esiLevel || 5) as ESILevel;

  return (
    <Link href={`/patient/${patient.id}`}>
      <Card
        className={cn(
          "group cursor-pointer border border-border/60 transition-all hover:border-border hover:bg-muted/30",
          patient.escalation_active && "ring-2 ring-red-500/40",
          className
        )}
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
            <Badge
              variant={patient.status === "active" ? "default" : "secondary"}
              className="shrink-0 text-[10px] px-1.5"
            >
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
              {patient.chief_complaint || card?.chiefComplaint || "No chief complaint"}
            </p>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground/70">
            <Clock className="h-3 w-3" />
            {timeAgo(patient.updated_at)}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
