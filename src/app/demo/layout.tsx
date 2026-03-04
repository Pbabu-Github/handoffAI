"use client";

import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { AlertTriangle } from "lucide-react";
import type { Nurse } from "@/types";

const MOCK_NURSE: Nurse = {
  id: "demo-nurse-id",
  full_name: "Demo Nurse",
  email: "demo@handoffai.test",
  avatar_url: "",
  created_at: new Date().toISOString(),
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar nurse={MOCK_NURSE} />
      <SidebarInset>
        {/* Demo banner */}
        <div className="flex items-center gap-2 bg-amber-500/10 border-b border-amber-500/20 px-4 py-1.5 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Demo Mode — this is mock data.{" "}
            <a href="/login" className="underline font-medium hover:text-amber-900 dark:hover:text-amber-300">
              Sign in
            </a>{" "}
            to use with real patients.
          </span>
        </div>
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-border/40 bg-background/95 px-4 backdrop-blur">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4!" />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex h-2 w-2 rounded-full bg-green-500" />
            <span>ER · Demo Shift</span>
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </SidebarInset>

      <script
        id="__SHIFT_DATA__"
        type="application/json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            shift: {
              id: "demo-shift-id",
              nurse_id: "demo-nurse-id",
              started_at: new Date().toISOString(),
              ended_at: null,
              unit: "ER",
              created_at: new Date().toISOString(),
            },
            nurseId: "demo-nurse-id",
          }),
        }}
      />
    </SidebarProvider>
  );
}
