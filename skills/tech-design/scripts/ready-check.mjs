#!/usr/bin/env node
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const USAGE = `Usage: ready-check.mjs <design folder>

Runs checks 1 to 6 of the ready gate in references/ready-gate.md: the ones a script can decide.
Prints one line per check, "<n> pass" or "<n> fail: <file>:<line>: <what>", one fail line per problem.
Exit status: 0 every check passes, 1 at least one fails, 2 usage or the folder does not exist.`;
const EXIT_PASS = 0;
const EXIT_FAIL = 1;
const EXIT_USAGE = 2;
const FILES = ["design.md", "state.md", "gaps.md", "glossary.md", "log.md"];
const FOLDERS = ["research", "questions", "input"];
const SECTIONS = [
  "Summary", "Context and scope", "Goals and non-goals", "Decisions", "Actors", "Requirements", "Design",
  "Failure modes", "Dependencies", "Alternatives", "Cross-cutting", "Assumptions and risks",
  "Acceptance criteria", "Open questions", "Sign-off",
];
const STATE_FIELDS = ["Status", "Size", "Types", "Created", "Updated"];
const NOTE_FIELDS = ["Domain", "Skills", "Preferences", "Constraints"];
const SIZES = { small: 300, medium: 600, big: 1200 };
const SECTION_NA_ALLOWED = { small: ["Actors", "Failure modes", "Dependencies", "Cross-cutting"], medium: ["Dependencies"], big: ["Dependencies"] };
const SUBSECTION_NA_ALLOWED = ["Design", "Cross-cutting"];
const GAP_COLUMNS = ["id", "question", "category", "type", "status", "owner", "waiting on", "asked", "due", "answer or source", "blocks"];
const GAP_TYPES = ["research", "prototype", "grilling", "task"];
const GAP_STATUSES = ["open", "research", "waiting-on-input", "decided", "accepted-risk"];
const OPEN_STATUSES = ["open", "research", "waiting-on-input"];
const NOT_APPLICABLE = /^n\/a\b/i;
const NOT_APPLICABLE_WITH_REASON = /^n\/a:\s*\S/i;

class Design {
  constructor(folder) {
    this.folder = folder;
  }

  has(entry) {
    return existsSync(join(this.folder, entry));
  }

  lines(file) {
    return this.has(file) ? readFileSync(join(this.folder, file), "utf8").split("\n") : [];
  }

  size() {
    const line = this.lines("state.md").find((text) => text.startsWith("Size:"));
    return line ? line.slice("Size:".length).trim() : null;
  }
}

function headingsOutsideCode(lines, marker) {
  const headings = [];
  let inFence = false;
  lines.forEach((text, index) => {
    if (text.trimStart().startsWith("```")) inFence = !inFence;
    else if (!inFence && text.startsWith(marker)) headings.push({ title: text.slice(marker.length).trim(), line: index + 1 });
  });
  return headings;
}

function checkFolder(design) {
  const problems = [];
  for (const file of FILES) if (!design.has(file)) problems.push(`${file}: missing`);
  for (const folder of FOLDERS) {
    if (!design.has(folder) || !statSync(join(design.folder, folder)).isDirectory()) problems.push(`${folder}/: missing`);
  }
  return [...problems, ...checkGapsShape(design)];
}

function checkGapsShape(design) {
  const rows = tableRows(design.lines("gaps.md"));
  if (rows.length === 0) return design.has("gaps.md") ? ["gaps.md: no table"] : [];
  const [header, ...body] = rows;
  const problems = [];
  const columns = header.cells.map((cell) => cell.toLowerCase());
  if (columns.join("|") !== GAP_COLUMNS.join("|")) problems.push(`gaps.md:${header.line}: columns are ${columns.join(", ")}, expected ${GAP_COLUMNS.join(", ")}`);
  const seen = new Set();
  for (const row of body) {
    const gap = Object.fromEntries(GAP_COLUMNS.map((column, index) => [column, (row.cells[index] || "").replace(/`/g, "")]));
    problems.push(...gapRowProblems(gap, row.line, seen));
    seen.add(gap.id);
  }
  return problems;
}

function gapRowProblems(gap, line, seen) {
  const problems = [];
  if (!/^G-\d{3,}$/.test(gap.id)) problems.push(`gaps.md:${line}: id ${JSON.stringify(gap.id)} is not G-001 and up`);
  if (seen.has(gap.id)) problems.push(`gaps.md:${line}: id ${gap.id} is used twice`);
  if (!GAP_TYPES.includes(gap.type)) problems.push(`gaps.md:${line}: type ${JSON.stringify(gap.type)} is not one of ${GAP_TYPES.join(", ")}`);
  if (!GAP_STATUSES.includes(gap.status)) problems.push(`gaps.md:${line}: status ${JSON.stringify(gap.status)} is not one of ${GAP_STATUSES.join(", ")}`);
  const waiting = gap.status === "waiting-on-input";
  for (const column of ["waiting on", "asked", "due"]) {
    const filled = gap[column] !== "" && gap[column] !== "-";
    if (waiting && !filled) problems.push(`gaps.md:${line}: ${gap.id} is waiting-on-input with no ${column}`);
    if (!waiting && filled) problems.push(`gaps.md:${line}: ${gap.id} fills ${column}, but is not waiting-on-input`);
  }
  return problems;
}

function tableRows(lines) {
  const rows = [];
  lines.forEach((text, index) => {
    const trimmed = text.trim();
    if (!trimmed.startsWith("|") || /^\|[\s:|-]+\|$/.test(trimmed)) return;
    rows.push({ line: index + 1, cells: trimmed.slice(1, trimmed.endsWith("|") ? -1 : undefined).split("|").map((cell) => cell.trim()) });
  });
  return rows;
}

function checkHeaders(design) {
  return [...checkDesignHeader(design.lines("design.md")), ...checkState(design.lines("state.md"))];
}

function checkDesignHeader(lines) {
  const problems = [];
  if (!/^# \S/.test(lines[0] || "")) problems.push("design.md:1: the first line is not the title (# <name>)");
  const owner = lines.slice(1).find((text) => text.trim() !== "");
  if (!/^Owner: \S/.test(owner || "")) problems.push("design.md:2: the line after the title is not Owner: <person>");
  return problems;
}

function checkState(lines) {
  const problems = [];
  if (!/^# .+: state$/.test(lines[0] || "")) problems.push("state.md:1: the first line is not # <name>: state");
  problems.push(...fieldsInOrder(lines, STATE_FIELDS, "state.md"));
  if (!SIZES[lineValue(lines, "Size")]) problems.push(`state.md: Size is ${JSON.stringify(lineValue(lines, "Size"))}, not small, medium, or big`);
  problems.push(...sectionHasText(lines, "Destination", "state.md"));
  const notes = lines.findIndex((text) => text.trim() === "## Notes");
  if (notes === -1) problems.push("state.md: no ## Notes");
  else problems.push(...fieldsInOrder(lines.slice(notes), NOTE_FIELDS, "state.md", notes));
  return problems;
}

function lineValue(lines, field) {
  const line = lines.find((text) => text.startsWith(`${field}:`));
  return line ? line.slice(field.length + 1).trim() : null;
}

function fieldsInOrder(lines, fields, file, offset = 0) {
  const problems = [];
  let previous = -1;
  for (const field of fields) {
    const index = lines.findIndex((text) => text.startsWith(`${field}:`));
    if (index === -1) problems.push(`${file}: no ${field}:`);
    else if (lines[index].slice(field.length + 1).trim() === "") problems.push(`${file}:${offset + index + 1}: ${field} has no value`);
    else if (index < previous) problems.push(`${file}:${offset + index + 1}: ${field} is out of order`);
    if (index !== -1) previous = index;
  }
  return problems;
}

function sectionHasText(lines, title, file) {
  const start = lines.findIndex((text) => text.trim() === `## ${title}`);
  if (start === -1) return [`${file}: no ## ${title}`];
  const body = bodyUntilNextHeading(lines, start, "## ");
  return body.some((text) => text.trim() !== "") ? [] : [`${file}:${start + 1}: ## ${title} is empty`];
}

function bodyUntilNextHeading(lines, start, marker) {
  const body = [];
  for (let index = start + 1; index < lines.length && !lines[index].startsWith(marker); index += 1) body.push(lines[index]);
  return body;
}

function checkSections(design) {
  const found = headingsOutsideCode(design.lines("design.md"), "## ");
  const problems = [];
  found.forEach((heading, index) => {
    if (heading.title !== SECTIONS[index]) problems.push(`design.md:${heading.line}: heading ${index + 1} is "## ${heading.title}", expected "## ${SECTIONS[index] || "(none: only 15 sections)"}"`);
  });
  for (const missing of SECTIONS.slice(found.length)) problems.push(`design.md: no "## ${missing}"`);
  return problems;
}

function checkNoBlankSection(design) {
  const lines = design.lines("design.md");
  const size = design.size();
  const problems = [];
  for (const section of sectionsOf(lines)) {
    problems.push(...blankProblems(section));
    problems.push(...notApplicableProblems(section, size));
  }
  return problems;
}

function sectionsOf(lines) {
  const headings = headingsOutsideCode(lines, "## ");
  return headings.map((heading, index) => {
    const end = index + 1 < headings.length ? headings[index + 1].line - 1 : lines.length;
    const body = lines.slice(heading.line, end);
    const firstSubsection = body.findIndex((text) => text.startsWith("### "));
    const ownBody = firstSubsection === -1 ? body : body.slice(0, firstSubsection);
    return { ...heading, ownBody, subsections: subsectionsOf(body, heading.line) };
  });
}

function subsectionsOf(body, sectionLine) {
  const headings = headingsOutsideCode(body, "### ");
  return headings.map((heading, index) => {
    const end = index + 1 < headings.length ? headings[index + 1].line - 1 : body.length;
    return { title: heading.title, line: sectionLine + heading.line, body: body.slice(heading.line, end) };
  });
}

function blankProblems(section) {
  const hasText = (body) => body.some((text) => text.trim() !== "");
  const problems = [];
  if (!hasText(section.ownBody) && section.subsections.length === 0) problems.push(`design.md:${section.line}: ## ${section.title} is blank`);
  for (const subsection of section.subsections) if (!hasText(subsection.body)) problems.push(`design.md:${subsection.line}: ### ${subsection.title} is blank`);
  return problems;
}

function notApplicableProblems(section, size) {
  const problems = [];
  const reasonProblem = (text, line) => (NOT_APPLICABLE.test(text.trim()) && !NOT_APPLICABLE_WITH_REASON.test(text.trim()) ? [`design.md:${line}: n/a without a reason`] : []);
  section.ownBody.forEach((text, offset) => {
    problems.push(...reasonProblem(text, section.line + offset + 1));
    if (NOT_APPLICABLE.test(text.trim()) && !(SECTION_NA_ALLOWED[size] || []).includes(section.title)) {
      problems.push(`design.md:${section.line + offset + 1}: n/a in ## ${section.title}, which size ${size} does not allow`);
    }
  });
  for (const subsection of section.subsections) {
    subsection.body.forEach((text, offset) => {
      problems.push(...reasonProblem(text, subsection.line + offset + 1));
      if (NOT_APPLICABLE.test(text.trim()) && !SUBSECTION_NA_ALLOWED.includes(section.title)) {
        problems.push(`design.md:${subsection.line + offset + 1}: n/a in ### ${subsection.title} under ## ${section.title}, where it is not allowed`);
      }
    });
  }
  return problems;
}

function checkBudget(design) {
  const budget = SIZES[design.size()];
  if (!budget) return [`state.md: no size, so no line budget`];
  const lines = design.lines("design.md");
  const count = lines[lines.length - 1] === "" ? lines.length - 1 : lines.length;
  return count <= budget ? [] : [`design.md: ${count} lines, over the ${budget}-line budget of size ${design.size()}`];
}

function checkNoOpenGap(design) {
  const [, ...body] = tableRows(design.lines("gaps.md"));
  const statusIndex = GAP_COLUMNS.indexOf("status");
  return body
    .filter((row) => OPEN_STATUSES.includes((row.cells[statusIndex] || "").replace(/`/g, "")))
    .map((row) => `gaps.md:${row.line}: ${row.cells[0]} is ${row.cells[statusIndex].replace(/`/g, "")}: ${row.cells[1]}`);
}

const CHECKS = [checkFolder, checkHeaders, checkSections, checkNoBlankSection, checkBudget, checkNoOpenGap];

function main(argv) {
  if (argv.length !== 1 || argv[0].startsWith("-") || !existsSync(argv[0]) || !statSync(argv[0]).isDirectory()) {
    process.stderr.write(`${USAGE}\n`);
    return EXIT_USAGE;
  }
  const design = new Design(argv[0]);
  let failed = 0;
  CHECKS.forEach((check, index) => {
    const problems = check(design);
    if (problems.length === 0) process.stdout.write(`${index + 1} pass\n`);
    for (const problem of problems) process.stdout.write(`${index + 1} fail: ${problem}\n`);
    if (problems.length > 0) failed += 1;
  });
  process.stdout.write(`checks 1-6: ${failed} failed\n`);
  return failed === 0 ? EXIT_PASS : EXIT_FAIL;
}

process.exitCode = main(process.argv.slice(2));
