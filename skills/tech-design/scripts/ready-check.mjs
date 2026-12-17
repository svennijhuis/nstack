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
const STATUSES = ["draft", "discussion", "ready", "approved", "abandoned"];
const TYPES = ["web", "api", "data", "integration"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LIST_MARKER = /^([-*+]|\d+[.)])\s+/;
const NOT_APPLICABLE = /^n\/a\s*(:|$)/i;
const NOT_APPLICABLE_WITH_REASON = /^n\/a:\s*\S/i;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

class Design {
  constructor(folder) {
    this.folder = folder;
  }

  has(entry) {
    return existsSync(join(this.folder, entry));
  }

  lines(file) {
    if (!this.has(file) || !statSync(join(this.folder, file)).isFile()) return [];
    return readFileSync(join(this.folder, file), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).map((text) => text.trimEnd());
  }

  size() {
    const size = lineValue(headerBlock(this.lines("state.md")), "Size");
    return Object.hasOwn(SIZES, size ?? "") ? size : null;
  }
}

// Which lines are inside a fenced code block (``` or ~~~, closed by the same mark at least as long).
function codeLines(lines) {
  const inCode = [];
  let open = null;
  for (const text of lines) {
    const fence = text.match(FENCE);
    if (open) {
      inCode.push(true);
      if (fence && fence[1][0] === open[0] && fence[1].length >= open.length && text.trim() === fence[1]) open = null;
    } else {
      inCode.push(Boolean(fence));
      if (fence) open = fence[1];
    }
  }
  return inCode;
}

function headingsOutsideCode(lines, marker) {
  const inCode = codeLines(lines);
  const headings = [];
  lines.forEach((text, index) => {
    if (!inCode[index] && text.startsWith(marker)) headings.push({ title: text.slice(marker.length).trim(), line: index + 1 });
  });
  return headings;
}

// The lines before the first ## heading: the title and the fields under it.
function headerBlock(lines) {
  const end = lines.findIndex((text) => text.startsWith("## "));
  return end === -1 ? lines : lines.slice(0, end);
}

function missingFile(design, file) {
  return design.has(file) ? [] : [`${file}: missing, so nothing to check`];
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
  if (!design.has("gaps.md")) return [];
  const rows = gapTable(design.lines("gaps.md"));
  if (rows.length === 0) return ["gaps.md: no table"];
  const [header, ...body] = rows;
  const problems = [];
  const columns = header.cells.map((cell) => plain(cell).toLowerCase());
  if (columns.join("|") !== GAP_COLUMNS.join("|")) problems.push(`gaps.md:${header.line}: columns are ${columns.join(", ")}, expected ${GAP_COLUMNS.join(", ")}`);
  const seen = new Set();
  for (const row of body) {
    if (row.cells.length !== GAP_COLUMNS.length) problems.push(`gaps.md:${row.line}: ${row.cells.length} cells, expected ${GAP_COLUMNS.length}`);
    const gap = Object.fromEntries(GAP_COLUMNS.map((column, index) => [column, plain(row.cells[index] || "")]));
    problems.push(...gapRowProblems(gap, row.line, seen));
    seen.add(gap.id);
  }
  return problems;
}

function plain(cell) {
  return cell.replace(/`/g, "").trim();
}

function gapRowProblems(gap, line, seen) {
  const problems = [];
  if (!/^G-\d{3,}$/.test(gap.id) || /^G-0+$/.test(gap.id)) problems.push(`gaps.md:${line}: id ${JSON.stringify(gap.id)} is not G-001 and up`);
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

// The rows of the first table outside code: the header and the body, without the separator line.
function gapTable(lines) {
  const inCode = codeLines(lines);
  const rows = [];
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    const isRow = !inCode[index] && trimmed.startsWith("|");
    if (!isRow && rows.length > 0) break;
    if (isRow && !/^\|[\s:|-]+\|?$/.test(trimmed)) rows.push({ line: index + 1, cells: splitCells(trimmed) });
  }
  return rows;
}

// Cells of a table row: split on | that is not escaped (\|) and not inside `code`.
function splitCells(row) {
  const cells = [];
  let cell = "";
  let inCode = false;
  const body = row.slice(1);
  for (let index = 0; index < body.length; index += 1) {
    const character = body[index];
    if (character === "\\" && body[index + 1] === "|") {
      cell += "|";
      index += 1;
    } else if (character === "`") {
      inCode = !inCode;
      cell += character;
    } else if (character === "|" && !inCode) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }
  if (cell.trim() !== "") cells.push(cell.trim());
  return cells;
}

function checkHeaders(design) {
  const missing = [...missingFile(design, "design.md"), ...missingFile(design, "state.md")];
  return [...missing, ...checkDesignHeader(design.lines("design.md")), ...checkState(design.lines("state.md"))];
}

function checkDesignHeader(lines) {
  if (lines.length === 0) return [];
  const problems = [];
  if (!/^# \S/.test(lines[0])) problems.push("design.md:1: the first line is not the title (# <name>)");
  const rest = headerBlock(lines).slice(1);
  const filled = rest.map((text, index) => ({ text, line: index + 2 })).filter((entry) => entry.text.trim() !== "");
  if (!/^Owner: \S/.test(filled[0]?.text || "")) problems.push("design.md:2: the line after the title is not Owner: <person>");
  for (const extra of filled.slice(1)) problems.push(`design.md:${extra.line}: text between Owner and ## Summary`);
  return problems;
}

function checkState(lines) {
  if (lines.length === 0) return [];
  const problems = [];
  const header = headerBlock(lines);
  if (!/^# .+: state$/.test(lines[0])) problems.push("state.md:1: the first line is not # <name>: state");
  problems.push(...fieldsInOrder(header, STATE_FIELDS, "state.md"));
  problems.push(...stateValueProblems(header));
  problems.push(...sectionHasText(lines, "Destination", "state.md"));
  const notes = lines.findIndex((text) => text.trim() === "## Notes");
  if (notes === -1) problems.push("state.md: no ## Notes");
  else problems.push(...fieldsInOrder(lines.slice(notes), NOTE_FIELDS, "state.md", notes));
  return problems;
}

function stateValueProblems(header) {
  const problems = [];
  const value = (field) => lineValue(header, field);
  if (value("Status") !== null && !STATUSES.includes(value("Status"))) problems.push(`state.md: Status is ${JSON.stringify(value("Status"))}, not one of ${STATUSES.join(", ")}`);
  if (!Object.hasOwn(SIZES, value("Size") ?? "")) problems.push(`state.md: Size is ${JSON.stringify(value("Size"))}, not small, medium, or big`);
  const types = (value("Types") ?? "").split(",").map((type) => type.trim());
  if (value("Types") !== null && !(types.length === 1 && types[0] === "none") && !types.every((type) => TYPES.includes(type))) {
    problems.push(`state.md: Types is ${JSON.stringify(value("Types"))}, not none or a list of ${TYPES.join(", ")}`);
  }
  for (const field of ["Created", "Updated"]) if (value(field) !== null && !DATE.test(value(field))) problems.push(`state.md: ${field} is ${JSON.stringify(value(field))}, not yyyy-mm-dd`);
  if (DATE.test(value("Created") ?? "") && DATE.test(value("Updated") ?? "") && value("Updated") < value("Created")) problems.push("state.md: Updated is before Created");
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
  if (!design.has("design.md")) return missingFile(design, "design.md");
  const found = headingsOutsideCode(design.lines("design.md"), "## ");
  const problems = [];
  found.forEach((heading, index) => {
    if (heading.title !== SECTIONS[index]) problems.push(`design.md:${heading.line}: heading ${index + 1} is "## ${heading.title}", expected "## ${SECTIONS[index] || "(none: only 15 sections)"}"`);
  });
  for (const missing of SECTIONS.slice(found.length)) problems.push(`design.md: no "## ${missing}"`);
  return problems;
}

function checkNoBlankSection(design) {
  if (!design.has("design.md")) return missingFile(design, "design.md");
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
    const subsections = subsectionsOf(body, heading.line);
    const ownBody = subsections.length === 0 ? body : body.slice(0, subsections[0].line - heading.line - 1);
    return { ...heading, ownBody, subsections };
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

function marker(text) {
  return text.trim().replace(LIST_MARKER, "");
}

function notApplicableProblems(section, size) {
  const problems = [];
  const reasonProblem = (text, line) => (NOT_APPLICABLE.test(marker(text)) && !NOT_APPLICABLE_WITH_REASON.test(marker(text)) ? [`design.md:${line}: n/a without a reason`] : []);
  section.ownBody.forEach((text, offset) => {
    problems.push(...reasonProblem(text, section.line + offset + 1));
    if (NOT_APPLICABLE.test(marker(text)) && !(SECTION_NA_ALLOWED[size] || []).includes(section.title)) {
      problems.push(`design.md:${section.line + offset + 1}: n/a in ## ${section.title}, which size ${size} does not allow`);
    }
  });
  for (const subsection of section.subsections) {
    subsection.body.forEach((text, offset) => {
      problems.push(...reasonProblem(text, subsection.line + offset + 1));
      if (NOT_APPLICABLE.test(marker(text)) && !SUBSECTION_NA_ALLOWED.includes(section.title)) {
        problems.push(`design.md:${subsection.line + offset + 1}: n/a in ### ${subsection.title} under ## ${section.title}, where it is not allowed`);
      }
    });
  }
  return problems;
}

function checkBudget(design) {
  if (!design.has("design.md")) return missingFile(design, "design.md");
  const size = design.size();
  if (!size) return [`state.md: no size, so no line budget`];
  const budget = SIZES[size];
  const lines = design.lines("design.md");
  let count = lines.length;
  while (count > 0 && lines[count - 1] === "") count -= 1;
  return count <= budget ? [] : [`design.md: ${count} lines, over the ${budget}-line budget of size ${design.size()}`];
}

function checkNoOpenGap(design) {
  if (!design.has("gaps.md")) return missingFile(design, "gaps.md");
  const [, ...body] = gapTable(design.lines("gaps.md"));
  const statusIndex = GAP_COLUMNS.indexOf("status");
  return body
    .filter((row) => OPEN_STATUSES.includes(plain(row.cells[statusIndex] || "")))
    .map((row) => `gaps.md:${row.line}: ${plain(row.cells[0] || "")} is ${plain(row.cells[statusIndex])}: ${row.cells[1] || ""}`);
}

const CHECKS = [checkFolder, checkHeaders, checkSections, checkNoBlankSection, checkBudget, checkNoOpenGap];

function main(argv) {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    process.stdout.write(`${USAGE}\n`);
    return EXIT_PASS;
  }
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
