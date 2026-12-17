#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseFlags, runCli, UsageError } from "./lib/cli.mjs";
import { Git } from "./lib/git.mjs";

const USAGE = `Usage:
  gate.mjs results --scope <scope.json> --results <folder> [--repo <dir>]
  gate.mjs report  --scope <scope.json> --results <folder> --report <report.json> [--repo <dir>]

--repo defaults to the repo the scope file names.

results  every runner returned a valid result, every changed line is in a part, every finding is well formed
report   every finding id is in exactly one report row, and each row has the right importance

Exit status: 0 pass, 1 at least one problem (each printed on its own line), 2 usage or unreadable file.`;
const EXIT_PASS = 0;
const EXIT_PROBLEMS = 1;
const IMPORTANCE_ORDER = ["high", "medium", "low", "question"];
const PART_AUDITORS = ["A", "B", "C", "E"];
const RUNNERS = ["session", "subagent", "inline"];
const RESOURCE_ID = /^r\d+$/;
const COMMANDS = {
  results: (checker) => checker.checkResults(),
  report: (checker) => checker.checkReport(),
};
const FLAGS = { values: { "--repo": "repo", "--scope": "scope", "--results": "results", "--report": "report" } };

function main(argv) {
  const [command, ...rest] = argv;
  if (!COMMANDS[command]) throw new UsageError(command ? `unknown command: ${command}` : "no command");
  const options = parseFlags(rest, FLAGS, { repo: null, scope: null, results: null, report: null });
  if (!options.scope || !options.results) throw new UsageError("--scope and --results are required");
  const checker = new ResultChecker(options);
  const problems = COMMANDS[command](checker);
  for (const problem of problems) process.stdout.write(`fail: ${problem}\n`);
  process.stdout.write(`${checker.summary()}\n`);
  return problems.length === 0 ? EXIT_PASS : EXIT_PROBLEMS;
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new UsageError(`cannot read ${path}: ${error.message}`);
  }
}

class ResultChecker {
  constructor(options) {
    this.options = options;
    this.scope = readJson(options.scope);
    this.git = new Git(resolve(options.repo || this.scope.repo));
    this.git.commitOf(this.scope.head.sha);
    this.results = [];
    this.lineCounts = new Map();
    this.acceptedNotChecked = new Set();
  }

  checkResults() {
    const problems = [...this.coverageProblems()];
    const runners = this.expectedRunners();
    for (const runner of runners) {
      const runnerProblems = this.checkRunner(runner);
      if (!this.acceptedNotChecked.has(labelOf(runner))) problems.push(...runnerProblems);
    }
    problems.push(...this.unexpectedResultFiles(runners));
    problems.push(...this.duplicateIdProblems());
    return problems;
  }

  unexpectedResultFiles(runners) {
    const expected = new Set(runners.map((runner) => `${labelOf(runner)}.json`));
    return readdirSync(this.options.results)
      .filter((name) => /^[A-F]-.+\.json$/.test(name) && !expected.has(name))
      .map((name) => `${name}: no runner has this part, pass, or resource`);
  }

  coverageProblems() {
    const { changedLines, linesInParts } = this.scope.totals;
    return changedLines === linesInParts ? [] : [`${changedLines - linesInParts} changed lines are in no part: run scope-change again`];
  }

  expectedRunners() {
    const runners = [];
    for (const auditor of PART_AUDITORS) for (const part of this.scope.auditors[auditor].parts) runners.push({ auditor, part });
    for (const pass of this.scope.auditors.F.passes) runners.push({ auditor: "F", part: pass.id });
    runners.push({ auditor: "D", part: "survey" });
    for (const resource of this.surveyResources()) runners.push({ auditor: "D", part: resource.id });
    return runners;
  }

  surveyResources() {
    const resources = this.readResult({ auditor: "D", part: "survey" })?.resources;
    return Array.isArray(resources) ? resources.filter((resource) => RESOURCE_ID.test(resource?.id || "")) : [];
  }

  readResult(runner) {
    const path = join(this.options.results, `${labelOf(runner)}.json`);
    if (!existsSync(path)) return null;
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
      return { unreadable: error.message };
    }
  }

  checkRunner(runner) {
    const label = labelOf(runner);
    const result = this.readResult(runner);
    if (!result) return [`${label}: no result (the runner did not return, or failed: run it again, or after a second failure list it in not_checked_runners of the report)`];
    if (result.unreadable || typeof result !== "object" || Array.isArray(result)) return [`${label}: the result is not a JSON object: ${result.unreadable || ""}`];
    const shape = this.shapeProblems(label, runner, result);
    const listed = Array.isArray(result.findings) ? result.findings : [];
    const findings = listed.flatMap((finding) => this.findingProblems(label, runner, finding));
    this.results.push({ ...runner, result: { ...result, findings: listed.filter((finding) => finding && typeof finding === "object") } });
    return [...shape, ...findings];
  }

  shapeProblems(label, runner, result) {
    const problems = [];
    if (result.auditor !== runner.auditor || result.part !== runner.part) problems.push(`${label}: the file says auditor ${result.auditor}, part ${result.part}`);
    if (!RUNNERS.includes(result.runner)) problems.push(`${label}: runner is ${JSON.stringify(result.runner)}, not one of ${RUNNERS.join(", ")}`);
    if (!Array.isArray(result.findings)) problems.push(`${label}: findings is not a list`);
    if (!Array.isArray(result.not_checked)) problems.push(`${label}: not_checked is not a list`);
    const nothing = result.nothing_to_check;
    if (nothing !== null && nothing !== undefined && (typeof nothing !== "string" || nothing.trim() === "")) problems.push(`${label}: nothing_to_check is null or a reason, not ${JSON.stringify(nothing)}`);
    if (nothing && result.findings?.length) problems.push(`${label}: nothing to check, but it returned findings`);
    if (PART_AUDITORS.includes(runner.auditor) && !nothing && result.context_read !== true) problems.push(`${label}: context_read is not true: the part was reviewed without what is around it`);
    if (runner.part === "survey") problems.push(...this.surveyProblems(label, result));
    return problems;
  }

  surveyProblems(label, result) {
    const problems = [];
    if (!Array.isArray(result.resources)) return [`${label}: the survey has no resources list`];
    for (const resource of result.resources) {
      if (!RESOURCE_ID.test(resource?.id || "") || !resource?.name) problems.push(`${label}: resource ${JSON.stringify(resource)} needs an id r1 and up and a name`);
    }
    if (result.findings?.length) problems.push(`${label}: the survey returns no findings`);
    return problems;
  }

  findingProblems(label, runner, finding) {
    if (!finding || typeof finding !== "object") return [`${label}: a finding is ${JSON.stringify(finding)}, not an object`];
    const problems = [];
    const expectedPrefix = this.idPrefix(runner);
    if (!new RegExp(`^${expectedPrefix}\\d+$`).test(finding.id || "")) problems.push(`${label}: id ${JSON.stringify(finding.id)} does not look like ${expectedPrefix}<n>`);
    if (!IMPORTANCE_ORDER.includes(finding.importance)) problems.push(`${label} ${finding.id}: importance ${JSON.stringify(finding.importance)}`);
    for (const field of ["what", "why", "check", "scenario"]) if (!finding[field]) problems.push(`${label} ${finding.id}: no ${field}`);
    problems.push(...this.placeProblems(label, runner, finding));
    if (runner.auditor === "D" && (!isStateFlow(finding.state_flow) || finding.visual)) problems.push(`${label} ${finding.id}: an auditor D finding has a State flow { resource, path, boxes } and no Visual`);
    if (runner.auditor !== "D" && finding.state_flow) problems.push(`${label} ${finding.id}: only auditor D has State flow`);
    return problems;
  }

  idPrefix(runner) {
    const runnersOfAuditor = this.runnerCount(runner.auditor);
    return runnersOfAuditor > 1 ? `${runner.auditor}-${runner.part}-` : `${runner.auditor}-`;
  }

  runnerCount(auditor) {
    if (PART_AUDITORS.includes(auditor)) return this.scope.auditors[auditor].parts.length;
    if (auditor === "F") return this.scope.auditors.F.passes.length;
    return this.surveyResources().length;
  }

  placeProblems(label, runner, finding) {
    const where = finding.where || {};
    if (!where.file) return [`${label} ${finding.id}: no file in Where`];
    if (where.file.startsWith("./") || where.file.startsWith("/")) return [`${label} ${finding.id}: Where file ${where.file} is not relative to the repo root (no ./ or /)`];
    const allowed = this.filesInReach(runner);
    if (allowed && !allowed.has(where.file)) return [`${label} ${finding.id}: ${where.file} is not a changed file or in this runner's context`];
    const lines = this.linesOf(where.file);
    if (lines === null) return [`${label} ${finding.id}: ${where.file} is not in the head or the base of the change`];
    const problems = [];
    for (const field of ["line", "end_line"]) {
      if (where[field] !== undefined && where[field] !== null && !(Number.isInteger(where[field]) && where[field] >= 1 && where[field] <= lines)) {
        problems.push(`${label} ${finding.id}: ${where.file} has ${lines} lines, Where says ${field} ${where[field]}`);
      }
    }
    if (where.line == null && !where.symbol) problems.push(`${label} ${finding.id}: Where has neither a line nor a symbol`);
    if (Number.isInteger(where.line) && Number.isInteger(where.end_line) && where.end_line < where.line) problems.push(`${label} ${finding.id}: end_line ${where.end_line} is before line ${where.line}`);
    return problems;
  }

  filesInReach(runner) {
    if (runner.auditor === "D") return null;
    const files = new Set(this.scope.files.flatMap((file) => [file.path, file.oldPath]));
    if (runner.auditor === "F") {
      const pass = this.scope.auditors.F.passes.find((candidate) => candidate.id === runner.part);
      for (const entry of [...(pass?.files || []).map((file) => ({ file })), ...(pass?.interface || []), ...(pass?.dependencies || []), ...(pass?.dependents || [])]) files.add(entry.file);
      return files;
    }
    const part = this.scope.parts.find((candidate) => candidate.id === runner.part);
    const context = part?.context || {};
    for (const entry of [...(context.functions || []), ...(context.borders || []), ...(context.imports || [])]) files.add(entry.file);
    for (const relation of context.relations || []) for (const hit of relation.hits) files.add(hit.file);
    return files;
  }

  linesOf(file) {
    if (!this.lineCounts.has(file)) {
      const text = this.git.fileAt(this.scope.head.sha, file) ?? this.git.fileAt(this.scope.from, file);
      this.lineCounts.set(file, text === null ? null : text.split("\n").length - (text.endsWith("\n") ? 1 : 0));
    }
    return this.lineCounts.get(file);
  }

  duplicateIdProblems() {
    const seen = new Set();
    const problems = [];
    for (const finding of this.allFindings()) {
      if (seen.has(finding.id)) problems.push(`id ${finding.id} is used twice`);
      seen.add(finding.id);
    }
    return problems;
  }

  allFindings() {
    return this.results.flatMap(({ result }) => result.findings);
  }

  checkReport() {
    if (!this.options.report) throw new UsageError("report needs --report");
    const report = readJson(this.options.report);
    for (const entry of report.not_checked_runners || []) {
      if (entry?.runner && entry?.reason) this.acceptedNotChecked.add(entry.runner);
    }
    const problems = this.checkResults();
    if (!Array.isArray(report.rows)) return [...problems, "the report has no rows list"];
    const findings = new Map(this.allFindings().map((finding) => [finding.id, finding]));
    const placed = new Map();
    report.rows.forEach((row, index) => {
      if (!Array.isArray(row.ids) || row.ids.length === 0) problems.push(`row ${index + 1}: no ids`);
      if (!IMPORTANCE_ORDER.includes(row.importance)) problems.push(`row ${index + 1}: importance ${JSON.stringify(row.importance)}`);
      const rowFiles = new Set((row.ids || []).map((id) => findings.get(id)?.where?.file).filter(Boolean));
      if (rowFiles.size > 1) problems.push(`row ${index + 1}: merges findings in different files (${[...rowFiles].join(", ")}); Merge keeps them apart`);
      for (const id of row.ids || []) {
        if (!findings.has(id)) problems.push(`row ${index + 1}: ${id} is not a finding any runner returned`);
        if (placed.has(id)) problems.push(`${id} is in row ${placed.get(id)} and row ${index + 1}`);
        placed.set(id, index + 1);
      }
      const expected = mergedImportance((row.ids || []).map((id) => findings.get(id)).filter(Boolean));
      if (expected && row.importance !== expected) problems.push(`row ${index + 1}: importance is ${row.importance}, the findings it holds make it ${expected}`);
    });
    for (const id of findings.keys()) if (!placed.has(id)) problems.push(`${id} is in no row: never drop a finding`);
    this.reportRows = report.rows.length;
    return problems;
  }

  summary() {
    const totals = this.scope.totals;
    const parts = [
      `changed lines: ${totals.changedLines}`,
      `lines in parts: ${totals.linesInParts}`,
      `left out: ${totals.leftOutFiles} files (${totals.leftOutLines} lines, not code)`,
      `parts: ${totals.parts}`,
      `runner results: ${this.results.length}`,
      `findings: ${this.allFindings().length}`,
    ];
    if (this.reportRows !== undefined) parts.push(`rows: ${this.reportRows}`);
    return parts.join(", ");
  }
}

function labelOf(runner) {
  return `${runner.auditor}-${runner.part}`;
}

function isStateFlow(value) {
  return Boolean(value) && typeof value === "object" && typeof value.resource === "string" && value.resource !== ""
    && (value.path === null || Number.isInteger(value.path)) && Array.isArray(value.boxes);
}

function mergedImportance(findings) {
  if (findings.length === 0) return null;
  const proven = findings.filter((finding) => finding.importance !== "question");
  if (proven.length === 0) return "question";
  return IMPORTANCE_ORDER.find((importance) => proven.some((finding) => finding.importance === importance));
}

process.exitCode = runCli(USAGE, main);
