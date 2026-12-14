import { classifyRole, prepareJob } from "./specialty";

describe("software role classification", () => {
  it.each([
    ["Full-stack Software Engineer", "Full stack"],
    ["Front End Engineer Intern", "Frontend"],
    ["Backend Developer", "Backend"],
    ["iOS Engineer", "Mobile"],
    ["Firmware Intern", "Embedded"],
    ["Software Engineer, Machine Learning", "AI & ML"],
    ["Data Engineer I", "Data engineering"],
    ["Site Reliability Engineer", "Infrastructure"],
    ["Software Engineer - Security", "Security"],
    ["Software Test Engineer", "Testing"],
    ["SWE Intern", "General SWE"],
    ["Product Manager, Developer Tools", null],
    ["Electrical Engineering Intern", null],
    ["Data Scientist", null],
    ["Software Sales", null],
    ["Marketing Intern, Android", null],
  ])("classifies %s", (role, expected) => {
    expect(classifyRole(role)).toBe(expected);
  });

  it("recognizes co-ops in mixed feeds and rejects missing or unsafe links", () => {
    const job = {
      id: "1", role: "Software Developer Co-op", category: "new_grad" as const,
      company: "Acme", location: "Remote", postedDate: "2026-12-10",
      isPostedToday: false, applicationUrl: "https://example.org/job",
    };
    expect(prepareJob(job)[0].category).toBe("intern");
    expect(prepareJob({ ...job, applicationUrl: "" })).toEqual([]);
    expect(prepareJob({ ...job, applicationUrl: "javascript:void(0)" })).toEqual([]);
  });
});
