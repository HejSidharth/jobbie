import type { JobSummary } from "./types";

// A title must signal software work before a specialty keyword can label it.
const software = /\b(?:swe|sde|sdet|sre|software (?:engineer\w*|dev\w*|intern\w*|co op|test\w*|programmer|quality|architect)|developer|programmer|firmware|(?:front end|frontend|back end|backend|full stack|fullstack|ios|android|mobile|web|platform|devops|site reliability|machine learning|ml|ai|cloud|data|embedded software|test automation) (?:engineer\w*|intern\w*|co op))\b/;
const unrelated = /\b(?:product manager|program manager|project manager|product management|marketing|recruiter|technical writer|data scientist|data analyst|sales engineer|business development|developer relations|developer advocate|ux designer)\b/;

const specialties: [string, RegExp][] = [
  ["Full stack", /\bfull ?stack\b/],
  ["Mobile", /\b(?:ios|android|mobile|swift|react native)\b/],
  ["Frontend", /\b(?:front ?end|ui|react|angular|vue|web)\b/],
  ["Backend", /\b(?:back ?end|server|api|distributed systems|storage)\b/],
  ["Embedded", /\b(?:embedded|firmware|robotics|rtos)\b/],
  ["AI & ML", /\b(?:ml|ai|machine learning|artificial intelligence|deep learning|computer vision|nlp|llms?)\b/],
  ["Data engineering", /\b(?:data engineer\w*|data platform|data infrastructure|etl)\b/],
  ["Infrastructure", /\b(?:platform|devops|sre|cloud|infrastructure|site reliability)\b/],
  ["Security", /\b(?:security|cybersecurity)\b/],
  ["Testing", /\b(?:test\w*|sdet|qa|quality assurance)\b/],
];

export function classifyRole(role: string): string | null {
  const title = role.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (unrelated.test(title) || !software.test(title)) return null;
  return specialties.find(([, pattern]) => pattern.test(title))?.[0] ?? "General SWE";
}

export function prepareJob(job: JobSummary) {
  const specialty = classifyRole(job.role);
  if (!specialty || !/^https?:\/\/[^\s]+$/i.test(job.applicationUrl)) return [];
  const category = /\b(intern(?:ship)?|co[- ]?op)\b/i.test(job.role) ? "intern" as const : job.category;
  return [{ ...job, specialty, category }];
}
