"use client";

import { cn } from "@/lib/utils";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MicButtonProps {
  isListening: boolean;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

export function MicButton({ isListening, onClick, disabled, className }: MicButtonProps) {
  return (
    <Button
      type="button"
      variant={isListening ? "destructive" : "outline"}
      size="lg"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative h-14 w-14 rounded-full p-0",
        isListening && "animate-pulse",
        className
      )}
    >
      {isListening && (
        <span className="absolute inset-0 rounded-full border-2 border-red-400 animate-ping" />
      )}
      {isListening ? (
        <MicOff className="h-6 w-6" />
      ) : (
        <Mic className="h-6 w-6" />
      )}
    </Button>
  );
}
