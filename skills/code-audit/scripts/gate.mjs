#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Git, GitError } from "./lib/git.mjs";

const USAGE = `Usage:
  gate.mjs results --scope <scope.json> --results <folder> [--repo <dir>]
  gate.mjs report  --scope <scope.json> --results <folder> --report <report.json> [--repo <dir>]

results  every runner returned a valid result, every changed line is in a part, every finding is well formed
report   every finding id is in exactly one report row, and each row has the right importance

Exit status: 0 pass, 1 at least one problem (each printed on its own line), 2 usage or unreadable file.`;
const EXIT_PASS = 0;
const EXIT_PROBLEMS = 1;
const EXIT_USAGE = 2;
const IMPORTANCE_ORDER = ["high", "medium", "low", "question"];
const PART_AUDITORS = ["A", "B", "C", "E"];
const RUNNERS = ["session", "subagent", "inline"];

class UsageError extends Error {}

function main(argv) {
  try {
    const [command, ...rest] = argv;
    const options = parseOptions(rest);
    const checker = new ResultChecker(options);
    const problems = command === "results" ? checker.checkResults() : command === "report" ? checker.checkReport() : unknownCommand(command);
    for (const problem of problems) process.stdout.write(`fail: ${problem}\n`);
    process.stdout.write(`${checker.summary()}\n`);
    return problems.length === 0 ? EXIT_PASS : EXIT_PROBLEMS;
  } catch (error) {
    if (!(error instanceof UsageError || error instanceof GitError)) throw error;
    process.stderr.write(`${error.message}\n\n${USAGE}\n`);
    return EXIT_USAGE;
  }
}

function unknownCommand(command) {
  throw new UsageError(command ? `unknown command: ${command}` : "no command");
}

function parseOptions(args) {
  const options = { repo: ".", scope: null, results: null, report: null };
  const valueFlags = { "--repo": "repo", "--scope": "scope", "--results": "results", "--report": "report" };
  for (let index = 0; index < args.length; index += 1) {
    const key = valueFlags[args[index]];
    if (!key) throw new UsageError(`unknown option: ${args[index]}`);
    if (args[index + 1] === undefined) throw new UsageError(`${args[index]} needs a value`);
    options[key] = args[(index += 1)];
  }
  if (!options.scope || !options.results) throw new UsageError("--scope and --results are required");
  return options;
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
    this.git = new Git(resolve(options.repo));
    this.results = [];
    this.lineCounts = new Map();
  }

  checkResults() {
    const problems = [...this.coverageProblems()];
    for (const runner of this.expectedRunners()) problems.push(...this.checkRunner(runner));
    problems.push(...this.duplicateIdProblems());
    return problems;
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
    const survey = this.readResult({ auditor: "D", part: "survey" });
    for (const resource of survey?.resources || []) runners.push({ auditor: "D", part: resource.id });
    return runners;
  }

  readResult({ auditor, part }) {
    const path = join(this.options.results, `${auditor}-${part}.json`);
    return existsSync(path) ? readJson(path) : null;
  }

  checkRunner(runner) {
    const label = `${runner.auditor}-${runner.part}`;
    const result = this.readResult(runner);
    if (!result) return [`${label}: no result (the runner did not return, or failed: run it again or list it under Not checked)`];
    this.results.push({ ...runner, result });
    return [...this.shapeProblems(label, runner, result), ...result.findings.flatMap((finding) => this.findingProblems(label, runner, finding))];
  }

  shapeProblems(label, runner, result) {
    const problems = [];
    if (result.auditor !== runner.auditor || result.part !== runner.part) problems.push(`${label}: the file says auditor ${result.auditor}, part ${result.part}`);
    if (!RUNNERS.includes(result.runner)) problems.push(`${label}: runner is ${JSON.stringify(result.runner)}, not one of ${RUNNERS.join(", ")}`);
    if (!Array.isArray(result.findings)) problems.push(`${label}: findings is not a list`);
    if (!Array.isArray(result.not_checked)) problems.push(`${label}: not_checked is not a list`);
    if (result.nothing_to_check && result.findings?.length) problems.push(`${label}: nothing to check, but it returned findings`);
    if (PART_AUDITORS.includes(runner.auditor) && !result.nothing_to_check && result.context_read !== true) problems.push(`${label}: context_read is not true: the part was reviewed without what is around it`);
    if (runner.part === "survey" && !Array.isArray(result.resources)) problems.push(`${label}: the survey has no resources list`);
    if (!Array.isArray(result.findings)) result.findings = [];
    return problems;
  }

  findingProblems(label, runner, finding) {
    const problems = [];
    const expectedPrefix = this.idPrefix(runner);
    if (!new RegExp(`^${expectedPrefix}\\d+$`).test(finding.id || "")) problems.push(`${label}: id ${JSON.stringify(finding.id)} does not look like ${expectedPrefix}<n>`);
    if (!IMPORTANCE_ORDER.includes(finding.importance)) problems.push(`${label} ${finding.id}: importance ${JSON.stringify(finding.importance)}`);
    for (const field of ["what", "check", "scenario"]) if (!finding[field]) problems.push(`${label} ${finding.id}: no ${field}`);
    problems.push(...this.placeProblems(label, finding));
    if (runner.auditor === "D" && (!finding.state_flow || finding.visual)) problems.push(`${label} ${finding.id}: an auditor D finding has State flow and no Visual`);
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
    return (this.readResult({ auditor: "D", part: "survey" })?.resources || []).length;
  }

  placeProblems(label, finding) {
    const where = finding.where || {};
    if (!where.file) return [`${label} ${finding.id}: no file in Where`];
    const lines = this.linesOf(where.file);
    if (lines === null) return [`${label} ${finding.id}: ${where.file} is not in the head or the base of the change`];
    const problems = [];
    for (const field of ["line", "end_line"]) {
      if (where[field] !== undefined && where[field] !== null && !(Number.isInteger(where[field]) && where[field] >= 1 && where[field] <= lines)) {
        problems.push(`${label} ${finding.id}: ${where.file} has ${lines} lines, Where says ${field} ${where[field]}`);
      }
    }
    if (where.line == null && !where.symbol) problems.push(`${label} ${finding.id}: Where has neither a line nor a symbol`);
    return problems;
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
    const problems = this.checkResults();
    if (!this.options.report) throw new UsageError("report needs --report");
    const report = readJson(this.options.report);
    if (!Array.isArray(report.rows)) return [...problems, "the report has no rows list"];
    const findings = new Map(this.allFindings().map((finding) => [finding.id, finding]));
    const placed = new Map();
    report.rows.forEach((row, index) => {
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

function mergedImportance(findings) {
  if (findings.length === 0) return null;
  const proven = findings.filter((finding) => finding.importance !== "question");
  if (proven.length === 0) return "question";
  return IMPORTANCE_ORDER.find((importance) => proven.some((finding) => finding.importance === importance));
}

process.exitCode = main(process.argv.slice(2));
