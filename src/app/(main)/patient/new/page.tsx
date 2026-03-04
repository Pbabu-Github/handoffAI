"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useShift } from "@/hooks/use-shift";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { MicButton } from "@/components/mic-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, Loader2, Send, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function NewPatientPage() {
  const router = useRouter();
  const { shift, hasActiveShift } = useShift();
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

  const currentText = isListening ? transcript : inputText;

  const handleSubmit = async () => {
    const text = currentText.trim();
    if (!text) {
      toast.error("Please describe the patient first");
      return;
    }
    if (!shift) {
      toast.error("Start a shift first");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/patient/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput: text,
          room: room || undefined,
          age: age ? parseInt(age) : undefined,
          shiftId: shift.id,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to create patient");
      }

      const patient = await res.json();
      toast.success("Patient card created");
      router.push(`/patient/${patient.id}`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to create patient card");
    } finally {
      setSubmitting(false);
    }
  };

  if (!hasActiveShift) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-4">
        <AlertCircle className="h-10 w-10 text-muted-foreground mb-3" />
        <h2 className="text-base font-medium mb-1">No Active Shift</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Go to the dashboard to start a shift first.
        </p>
        <Button variant="outline" size="sm" onClick={() => router.push("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">New Patient</h1>
        <p className="text-sm text-muted-foreground">
          Speak or type a description — AI will structure it into a patient card
        </p>
      </div>

      {/* Optional Fields */}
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

      {/* Voice + Text Input */}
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
            placeholder={`"67 year old male, chest pain radiating to left arm, diaphoretic, BP 160/90, gave aspirin 325mg and nitro, EKG ordered, cardiology consult pending, came in 45 minutes ago"`}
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
        </CardContent>
      </Card>
    </div>
  );
}
