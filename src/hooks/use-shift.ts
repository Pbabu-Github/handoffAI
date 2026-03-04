"use client";

import { useState, useEffect, useCallback } from "react";
import type { Shift } from "@/types";

interface ShiftData {
  shift: Shift | null;
  nurseId: string;
}

export function useShift() {
  const [shiftData, setShiftData] = useState<ShiftData>({
    shift: null,
    nurseId: "",
  });

  useEffect(() => {
    const el = document.getElementById("__SHIFT_DATA__");
    if (el?.textContent) {
      try {
        setShiftData(JSON.parse(el.textContent));
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  const startShift = useCallback(async (unit: string = "ER") => {
    const res = await fetch("/api/shift/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unit }),
    });
    if (res.ok) {
      const shift = await res.json();
      setShiftData((prev) => ({ ...prev, shift }));
      return shift;
    }
    return null;
  }, []);

  const endShift = useCallback(async () => {
    if (!shiftData.shift) return;
    const res = await fetch("/api/shift/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shiftId: shiftData.shift.id }),
    });
    if (res.ok) {
      setShiftData((prev) => ({ ...prev, shift: null }));
    }
  }, [shiftData.shift]);

  return {
    shift: shiftData.shift,
    nurseId: shiftData.nurseId,
    hasActiveShift: !!shiftData.shift,
    startShift,
    endShift,
  };
}
