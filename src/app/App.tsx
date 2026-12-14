import { BriefcaseBusiness, Check, GraduationCap, Layers, Settings } from "lucide-react";
import { useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { JobsExplorer } from "@/components/jobs/JobsExplorer";
import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Focus } from "@/jobs/types";

const choices = [
  { value: "intern", label: "Internships", description: "Internships and co-ops", icon: GraduationCap },
  { value: "new_grad", label: "Jobs", description: "New grad and entry-level positions", icon: BriefcaseBusiness },
  { value: "both", label: "Both", description: "All software engineering opportunities", icon: Layers },
] as const;

function JobBoard() {
  const navigate = useNavigate();
  const [focus, setFocus] = useState<Focus | undefined>(() => {
    const stored = localStorage.getItem("jobbie-focus");
    return choices.find(choice => choice.value === stored)?.value;
  });

  function choose(value: Focus) {
    setFocus(value);
    localStorage.setItem("jobbie-focus", value);
    navigate("/jobs", { replace: true });
  }

  const preferences = (
    <section className="mx-auto max-w-lg py-12 sm:py-24">
      <p className="mb-3 text-sm font-medium text-muted-foreground">{focus ? "Settings" : "Software engineering"}</p>
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">What are you focused on?</h1>
      <div className="space-y-3">
        {choices.map(({ value, label, description, icon: Icon }) => (
          <button key={value} aria-label={label} aria-pressed={focus === value} onClick={() => choose(value)}
            className={cn("flex w-full items-center gap-4 rounded-2xl border bg-card p-5 text-left transition hover:bg-muted",
              focus === value && "border-foreground")}>
            <Icon className="shrink-0" />
            <span className="flex-1">
              <span className="block font-semibold">{label}</span>
              <span className="text-sm text-muted-foreground">{description}</span>
            </span>
            {focus === value && <Check size={18} />}
          </button>
        ))}
      </div>
      {focus && <Button asChild variant="ghost" className="mt-6"><Link to="/jobs">Back to listings</Link></Button>}
    </section>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 font-sans sm:px-8">
      <header className="flex h-16 items-center justify-between border-b">
        <Link className="text-xl font-bold tracking-tight" to="/jobs">Jobbie</Link>
        {focus && <Link to="/settings" className="flex items-center gap-2 text-sm hover:underline"><Settings size={16} />Settings</Link>}
      </header>
      <main className="py-8">
        <Routes>
          <Route path="/settings" element={preferences} />
          <Route path="/jobs" element={focus ? <JobsExplorer focus={focus} /> : preferences} />
          <Route path="*" element={<Navigate to="/jobs" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><JobBoard /></BrowserRouter>
    </ThemeProvider>
  );
}
