import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { JobsExplorer } from "@/components/jobs/JobsExplorer";

const jobsPayload = {
  generatedAt: "2026-03-26T00:00:00.000Z",
  timezone: "America/Chicago",
  pageSize: 50,
  totalJobs: 2,
  jobs: [
    {
      id: "job-1",
      category: "intern",
      company: "Acme",
      role: "Frontend Engineer Intern",
      location: "Remote",
      applicationUrl: "https://example.com/job-1",
      postedDate: "2026-03-25",
      isPostedToday: true,
    },
    {
      id: "job-2",
      category: "new_grad",
      company: "Beta",
      role: "Software Engineer",
      location: "Austin, TX",
      applicationUrl: "https://example.com/job-2",
      postedDate: "2026-03-24",
      isPostedToday: false,
    },
  ],
};

const metaPayload = {
  generatedAt: "2026-03-26T00:00:00-5",
  timezone: "America/Chicago",
  activeJobCount: 2,
  todayJobCount: 1,
  parseWarnings: [],
};

describe("JobsExplorer", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const payload = url.includes("jobs-meta.json") ? metaPayload : jobsPayload;

      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          "content-type": "application/json",
        },
      });
    }));
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("remembers company choices and combines them with category and date", async () => {
    const view = render(<JobsExplorer />);
    await screen.findByText("Frontend Engineer Intern");
    expect(screen.getByText(/Updated Mar 26, 2026/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "All companies" }));
    fireEvent.change(screen.getByLabelText("Find companies"), { target: { value: "bet" } });
    expect(screen.queryByRole("checkbox", { name: "Acme" })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Beta" }));
    fireEvent.click(screen.getByText("Done"));
    view.unmount();
    render(<JobsExplorer />);
    await screen.findByText("No matching jobs in Internships.");
    fireEvent.click(screen.getByRole("button", { name: "New Grad" }));
    expect(screen.getByText("Software Engineer")).toBeVisible();
    fireEvent.click(screen.getByLabelText("Posted today"));
    expect(screen.queryByText("Software Engineer")).toBeNull();
    fireEvent.click(screen.getByText("Clear filters"));
    expect(screen.getByText("Software Engineer")).toBeVisible();
  });

  it("ignores quick scrolls and hides a read job only after returning", async () => {
    let report!: (entries: Partial<IntersectionObserverEntry>[]) => void;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: typeof report) { report = callback; }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    const view = render(<JobsExplorer />);
    const role = await screen.findByText("Frontend Engineer Intern");
    const target = role.closest("[data-job-id]")!;
    vi.useFakeTimers();
    report([{ target, intersectionRatio: 1 }]);
    act(() => vi.advanceTimersByTime(500));
    report([{ target, intersectionRatio: 0 }]);
    act(() => vi.advanceTimersByTime(1000));
    expect(localStorage.getItem("jobbie-viewed-jobs")).toBe("[]");
    report([{ target, intersectionRatio: 1 }]);
    act(() => vi.advanceTimersByTime(1000));
    expect(localStorage.getItem("jobbie-viewed-jobs")).toBe('["job-1"]');
    expect(role).toBeInTheDocument();
    vi.useRealTimers();
    view.unmount();
    render(<JobsExplorer />);
    await screen.findByText("No matching jobs in Internships.");
    fireEvent.click(screen.getByLabelText("Include seen"));
    expect(screen.getByText("Frontend Engineer Intern")).toBeInTheDocument();
  });

  it("keeps saved jobs accessible outside the watchlist and clears history separately", async () => {
    localStorage.setItem("jobbie-saved-jobs", '["job-1"]');
    localStorage.setItem("jobbie-viewed-jobs", '["job-1"]');
    localStorage.setItem("jobbie-companies", '["Beta"]');
    vi.stubGlobal("confirm", () => true);
    render(<JobsExplorer />);
    fireEvent.click(screen.getByRole("button", { name: "Saved" }));
    await screen.findByText("Frontend Engineer Intern");
    fireEvent.click(screen.getByRole("button", { name: "Internships" }));
    fireEvent.click(screen.getByText("Clear seen history"));
    expect(localStorage.getItem("jobbie-viewed-jobs")).toBe("[]");
    expect(localStorage.getItem("jobbie-saved-jobs")).toBe('["job-1"]');
    expect(localStorage.getItem("jobbie-companies")).toBe('["Beta"]');
  });

  it("archives a job out of the main list and keeps it in archived storage", async () => {
    render(<JobsExplorer />);

    expect(await screen.findByText("Frontend Engineer Intern")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Archive job"));

    await waitFor(() => {
      expect(screen.queryByText("Frontend Engineer Intern")).not.toBeInTheDocument();
    });

    expect(localStorage.getItem("jobbie-archived-jobs")).toBe(JSON.stringify(["job-1"]));

    fireEvent.click(screen.getByRole("button", { name: "Archived" }));

    expect(await screen.findByText("Frontend Engineer Intern")).toBeInTheDocument();
  });
});
