"use client";

import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import type { EscalationAlert as EscalationAlertType } from "@/types";

interface EscalationAlertProps {
  alert: EscalationAlertType;
  className?: string;
}

const severityStyles = {
  critical: "border-red-500 bg-red-50 text-red-900 dark:bg-red-950/30 dark:text-red-200",
  medium: "border-orange-500 bg-orange-50 text-orange-900 dark:bg-orange-950/30 dark:text-orange-200",
  low: "border-yellow-500 bg-yellow-50 text-yellow-900 dark:bg-yellow-950/30 dark:text-yellow-200",
};

export function EscalationAlert({ alert, className }: EscalationAlertProps) {
  if (!alert.active) return null;

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border-l-4 px-3 py-2 text-sm",
        severityStyles[alert.severity],
        className
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="font-medium">{alert.message}</span>
    </div>
  );
}
