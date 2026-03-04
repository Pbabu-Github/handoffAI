"use client";

import { cn } from "@/lib/utils";
import type { ESILevel } from "@/types";
import { ESI_CONFIG } from "@/types";

interface ESIBadgeProps {
  level: ESILevel;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function ESIBadge({ level, size = "md", showLabel = true, className }: ESIBadgeProps) {
  const config = ESI_CONFIG[level];

  const sizeClasses = {
    sm: "px-1.5 py-0.5 text-[10px]",
    md: "px-2 py-0.5 text-xs",
    lg: "px-3 py-1 text-sm",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap",
        config.color,
        config.textColor,
        sizeClasses[size],
        level === 1 && "animate-pulse",
        className
      )}
    >
      ESI {level}
      {showLabel && <span className="hidden sm:inline">· {config.label}</span>}
    </span>
  );
}
