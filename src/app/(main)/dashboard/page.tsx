"use client";

import { useEffect, useState, useCallback } from "react";
import { useShift } from "@/hooks/use-shift";
import { PatientCard } from "@/components/patient-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, ArrowRightLeft, Play, Activity } from "lucide-react";
import Link from "next/link";
import type { Patient } from "@/types";

export default function DashboardPage() {
  const { shift, hasActiveShift, startShift } = useShift();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [showStartShift, setShowStartShift] = useState(false);
  const [unit, setUnit] = useState("ER");
  const [starting, setStarting] = useState(false);

  const fetchPatients = useCallback(async () => {
    if (!shift) {
      setPatients([]);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/patients?shiftId=${shift.id}&status=active`);
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
      }
    } catch (e) {
      console.error("Failed to fetch patients:", e);
    } finally {
      setLoading(false);
    }
  }, [shift]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    if (!hasActiveShift && !loading) {
      setShowStartShift(true);
    }
  }, [hasActiveShift, loading]);

  const handleStartShift = async () => {
    setStarting(true);
    await startShift(unit);
    setShowStartShift(false);
    setStarting(false);
    window.location.reload();
  };

  const activePatients = patients.filter((p) => p.status === "active");

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {hasActiveShift
              ? `${activePatients.length} active patient${activePatients.length !== 1 ? "s" : ""}`
              : "Start a shift to begin"}
          </p>
        </div>
        {hasActiveShift && (
          <div className="flex items-center gap-2">
            <Button asChild size="sm">
              <Link href="/patient/new">
                <UserPlus className="mr-2 h-4 w-4" />
                New Patient
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/handoff">
                <ArrowRightLeft className="mr-2 h-4 w-4" />
                Handoff
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Patient Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : activePatients.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activePatients.map((patient) => (
            <PatientCard key={patient.id} patient={patient} />
          ))}
        </div>
      ) : hasActiveShift ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
            <Activity className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-base font-medium mb-1">No patients yet</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-xs">
            Add your first patient to start building your section
          </p>
          <Button asChild size="sm">
            <Link href="/patient/new">
              <UserPlus className="mr-2 h-4 w-4" />
              New Patient
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Start Shift Dialog */}
      <Dialog open={showStartShift} onOpenChange={setShowStartShift}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Start Your Shift</DialogTitle>
            <DialogDescription>
              Begin your shift to start tracking patients and handoffs.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="unit" className="text-sm">Unit</Label>
              <Input
                id="unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g., ER, ICU, Med-Surg"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleStartShift} disabled={starting} className="w-full">
              <Play className="mr-2 h-4 w-4" />
              {starting ? "Starting..." : "Start Shift"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
