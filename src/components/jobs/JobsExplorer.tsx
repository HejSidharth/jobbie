import { Archive, ArrowUpRight, CheckCircle2, Heart, RotateCcw, Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { prepareJob } from "@/jobs/specialty";
import type { Focus, JobsIndexFile } from "@/jobs/types";
import { cn } from "@/lib/utils";
import { CompanyPicker } from "./CompanyPicker";
import { useJobHistory, useStoredList } from "./useJobHistory";

const titles = { intern: "Internships", new_grad: "Jobs", both: "Internships & Jobs" };
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const formatDate = (value: string) => date.format(new Date(value.slice(0, 10) + "T00:00:00"));

function clean(value: string) {
  if (value.includes("&")) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = value;
    value = textarea.value;
  }
  return value.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim();
}

function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
}

export function JobsExplorer({ focus }: { focus: Focus }) {
  const [feed, setFeed] = useState<JobsIndexFile>();
  const [error, setError] = useState(false);
  const [view, setView] = useState<"Feed" | "Saved" | "Archived">("Feed");
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [status, setStatus] = useState("All");
  const [today, setToday] = useState(false);
  const [companies, setCompanies] = useStoredList("jobbie-companies");
  const [saved, setSaved] = useStoredList("jobbie-saved-jobs");
  const [applied, setApplied] = useStoredList("jobbie-applied-jobs");
  const [archived, setArchived] = useStoredList("jobbie-archived-jobs");
  const { list, observe, hidden, history, markAsViewed, restore, refresh } = useJobHistory();
  const [limit, setLimit] = useState(50);
  const query = useDeferredValue(search.trim().toLowerCase());
  const browsing = view === "Feed";

  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "data/jobs-index.json", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Feed unavailable");
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data.jobs)) throw new Error("Invalid feed");
        if (!controller.signal.aborted) setFeed(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);

  const jobs = useMemo(() => (feed?.jobs ?? []).flatMap(prepareJob).map(job => ({
    ...job, company: clean(job.company) || job.company, role: clean(job.role), location: clean(job.location),
  })), [feed]);
  const focused = useMemo(() => jobs.filter(job => focus === "both" || job.category === focus), [jobs, focus]);
  const options = useMemo(() => [...new Set(focused.map(job => job.company))].sort((a, b) => a.localeCompare(b)), [focused]);
  const specialties = useMemo(() => [...new Set(focused.map(job => job.specialty))].sort(), [focused]);
  const archive = useMemo(() => new Set([...history, ...archived]), [history, archived]);

  const matches = useMemo(() => (browsing ? focused : jobs).filter(job => {
    if (browsing) {
      if (hidden.has(job.id) || archived.includes(job.id) || applied.includes(job.id)) return false;
      if (today && !job.isPostedToday) return false;
      if (specialty && specialty !== job.specialty) return false;
      if (companies.length && !companies.includes(job.company)) return false;
    } else if (view === "Saved") {
      if (!saved.includes(job.id) && !applied.includes(job.id)) return false;
      if (status !== "All" && (status === "Applied") !== applied.includes(job.id)) return false;
    } else if (!archive.has(job.id)) return false;
    return !query || [job.role, job.company, job.location, job.specialty].some(field => field.toLowerCase().includes(query));
  }), [browsing, focused, jobs, hidden, archived, applied, today, specialty, companies, view, saved, status, archive, query]);

  useEffect(() => setLimit(50), [view, query, specialty, companies, today, status]);
  const rows = matches.slice(0, limit);
  const pageKey = rows.map(job => job.id).join(",");
  useEffect(() => {
    if (browsing) return observe();
  }, [observe, browsing, pageKey]);

  function switchView(next: typeof view) {
    if (next === view) return;
    refresh();
    setView(next);
    setSearch("");
    setStatus("All");
  }

  const filtered = search || (browsing && (companies.length || specialty || today)) || status !== "All";
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Software engineering</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{browsing ? titles[focus] : view}</h1>
        </div>
        <nav aria-label="Listings" className="flex gap-1 rounded-xl bg-muted p-1">
          {(["Feed", "Saved", "Archived"] as const).map(name => (
            <button key={name} aria-pressed={view === name} onClick={() => switchView(name)}
              className={cn("rounded-lg px-4 py-2 text-sm font-medium", view === name ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {name}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
          <input type="search" aria-label="Search jobs" placeholder="Role, company or location" value={search}
            onChange={event => setSearch(event.target.value)} className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm" />
        </label>
        {browsing && <>
          <CompanyPicker options={options} selected={companies} onChange={setCompanies} />
          <select aria-label="Specialty" value={specialty} onChange={event => setSpecialty(event.target.value)}
            className="h-10 rounded-xl border bg-card px-3 text-sm">
            <option value="">All specialties</option>
            {specialties.map(name => <option key={name}>{name}</option>)}
          </select>
          <label className="flex items-center gap-2 px-2 py-2 text-sm">
            <input type="checkbox" checked={today} onChange={event => setToday(event.target.checked)} />
            Posted today
          </label>
        </>}
        {view === "Saved" && (
          <select aria-label="Application status" value={status} onChange={event => setStatus(event.target.value)}
            className="h-10 rounded-xl border bg-card px-3 text-sm">
            {["All", "Pending", "Applied"].map(name => <option key={name}>{name}</option>)}
          </select>
        )}
        {!!filtered && <Button variant="ghost" onClick={() => {
          setSearch("");
          setStatus("All");
          if (browsing) { setCompanies([]); setSpecialty(""); setToday(false); }
        }}>Clear filters</Button>}
      </div>

      {error ? <div>Couldn’t load listings. <Button onClick={() => window.location.reload()}>Retry</Button></div>
        : !feed ? <p role="status">Loading listings…</p>
        : <>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span role="status">{matches.length.toLocaleString()} {matches.length === 1 ? "match" : "matches"}</span>
            <span>Updated {formatDate(feed.generatedAt)}</span>
          </div>
          {!rows.length && <div className="py-16 text-center">
            <p>{filtered ? "No matching listings." : browsing ? "You’re caught up." : "No listings here yet."}</p>
            {browsing && archive.size > 0 && <Button className="mt-4" variant="outline" onClick={() => switchView("Archived")}>View archive</Button>}
          </div>}
          <div ref={list} className="grid gap-3">
            {rows.map(job => {
              const id = job.id;
              const isSaved = saved.includes(id);
              const isApplied = applied.includes(id);
              const inArchive = view === "Archived";
              return (
                <article key={id} data-job-id={id} className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded-md bg-muted px-2 py-1 font-medium text-foreground">{job.specialty}</span>
                      <span>{job.category === "intern" ? "Internship" : "Job"}</span>
                      <span>·</span>
                      <time dateTime={job.postedDate}>{job.isPostedToday ? "Today" : formatDate(job.postedDate)}</time>
                    </div>
                    <h2 className="break-words font-semibold">{job.role}</h2>
                    <p className="break-words text-sm">{job.company} <span className="text-muted-foreground">· {job.location}</span></p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {view !== "Saved" && <Button size="icon" variant="ghost" aria-label={inArchive ? "Restore archived job" : "Archive job"}
                      title={inArchive ? "Restore" : "Archive"} onClick={() => {
                        if (inArchive) {
                          restore(id);
                          setArchived(prev => prev.filter(item => item !== id));
                        } else {
                          setArchived(prev => [...new Set([...prev, id])]);
                        }
                      }}>
                      {inArchive ? <RotateCcw size={17} /> : <Archive size={17} />}
                    </Button>}
                    <Button variant="ghost" size="icon" aria-label={isSaved ? "Unsave job" : "Save job"}
                      title={isSaved ? "Unsave" : "Save"} onClick={() => setSaved(prev => toggle(prev, id))}>
                      <Heart size={17} className={isSaved ? "fill-rose-400 text-rose-400" : ""} />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={isApplied ? "Undo applied" : "Mark as applied"}
                      title={isApplied ? "Undo applied" : "Mark as applied"} aria-pressed={isApplied} onClick={() => {
                        if (!isApplied && !isSaved) setSaved(prev => [...prev, id]);
                        setApplied(prev => toggle(prev, id));
                      }}>
                      <CheckCircle2 size={17} className={isApplied ? "text-emerald-500" : ""} />
                    </Button>
                    <Button asChild className="ml-auto gap-1 rounded-xl">
                      <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer"
                        onClick={() => markAsViewed(id)}>Apply <ArrowUpRight size={15} /></a>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
          {matches.length > limit && <div className="text-center">
            <Button variant="outline" onClick={() => setLimit(limit + 50)}>Load more</Button>
          </div>}
        </>}
    </section>
  );
}
