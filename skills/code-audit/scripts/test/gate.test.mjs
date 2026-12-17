import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), "..");
const IDENTITY = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@localhost", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@localhost" };

function git(directory, ...args) {
  return execFileSync("git", args, { cwd: directory, encoding: "utf8", env: { ...process.env, ...IDENTITY } });
}

function gate(args) {
  try {
    return { status: 0, output: execFileSync("node", [join(SCRIPTS, "gate.mjs"), ...args], { encoding: "utf8" }) };
  } catch (error) {
    return { status: error.status, output: `${error.stdout}${error.stderr}` };
  }
}

function emptyResult(auditor, part, extra = {}) {
  return { auditor, part, runner: "subagent", context_read: true, nothing_to_check: null, findings: [], not_checked: [], ...extra };
}

function finding(id, importance, extra = {}) {
  return { id, where: { file: "src/total.js", line: 2 }, what: "returns the wrong total", why: "callers pay three times the price", check: "principle-functions rule 1", scenario: "computeTotal(2) returns 6", importance, visual: null, state_flow: null, ...extra };
}

describe("gate", () => {
  let repo;
  let scopeFile;
  let results;

  before(() => {
    repo = mkdtempSync(join(tmpdir(), "gate-test-"));
    git(repo, "init", "-q", "-b", "main");
    mkdirSync(join(repo, "src"));
    writeFileSync(join(repo, "src/total.js"), "function computeTotal(input) {\n  return input * 2;\n}\n");
    writeFileSync(join(repo, "src/other.js"), "export const other = 1;\n");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "base");
    git(repo, "checkout", "-q", "-b", "change");
    writeFileSync(join(repo, "src/total.js"), "function computeTotal(input) {\n  return input * 3;\n}\n");
    git(repo, "commit", "-q", "-am", "change");
    scopeFile = join(repo, "..", `${repo.split("/").pop()}-scope.json`);
    execFileSync("node", [join(SCRIPTS, "scope-change.mjs"), "change", "--repo", repo, "--base", "main", "--out", scopeFile]);
  });

  beforeEach(() => {
    results = mkdtempSync(join(tmpdir(), "gate-results-"));
    for (const auditor of ["A", "B", "C", "E"]) writeResult(emptyResult(auditor, "p1"));
    writeResult(emptyResult("F", "m1"));
    writeResult(emptyResult("D", "survey", { resources: [] }));
  });

  after(() => rmSync(repo, { recursive: true, force: true }));

  function writeResult(result) {
    writeFileSync(join(results, `${result.auditor}-${result.part}.json`), JSON.stringify(result));
  }

  function checkResults() {
    return gate(["results", "--repo", repo, "--scope", scopeFile, "--results", results]);
  }

  it("passes when every runner returned and every finding is well formed", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "low")] }));
    const { status, output } = checkResults();
    assert.equal(status, 0, output);
    assert.match(output, /changed lines: 2, lines in parts: 2/);
  });

  it("fails when a runner did not return", () => {
    rmSync(join(results, "B-p1.json"));
    const { status, output } = checkResults();
    assert.equal(status, 1);
    assert.match(output, /B-p1: no result/);
  });

  it("fails when a part was reviewed without its context", () => {
    writeResult(emptyResult("A", "p1", { context_read: false }));
    assert.match(checkResults().output, /A-p1: context_read is not true/);
  });

  it("fails on a line that does not exist and on a bad importance", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "urgent", { where: { file: "src/total.js", line: 99 } })] }));
    const { output } = checkResults();
    assert.match(output, /has 3 lines, Where says line 99/);
    assert.match(output, /importance "urgent"/);
  });

  it("fails on an auditor D finding with a Visual and no State flow", () => {
    writeResult(emptyResult("D", "survey", { resources: [{ id: "r1", name: "order" }] }));
    writeResult(emptyResult("D", "r1", { findings: [finding("D-1", "question", { visual: "flowchart TD" })] }));
    assert.match(checkResults().output, /auditor D finding has a State flow \{ resource, path, boxes \} and no Visual/);
  });

  it("fails when a resource from the survey has no result", () => {
    writeResult(emptyResult("D", "survey", { resources: [{ id: "r1", name: "order" }] }));
    assert.match(checkResults().output, /D-r1: no result/);
  });

  it("fails a report that drops a finding or lowers its importance", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "high"), finding("A-2", "low")] }));
    writeResult(emptyResult("C", "p1", { findings: [finding("C-1", "question")] }));
    const reportFile = join(results, "report.json");
    writeFileSync(reportFile, JSON.stringify({ rows: [{ importance: "medium", ids: ["A-1", "C-1"] }] }));
    const { status, output } = gate(["report", "--repo", repo, "--scope", scopeFile, "--results", results, "--report", reportFile]);
    assert.equal(status, 1);
    assert.match(output, /row 1: importance is medium, the findings it holds make it high/);
    assert.match(output, /A-2 is in no row/);
  });

  it("passes a report where a question merged into a proven finding takes its importance", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "low")] }));
    writeResult(emptyResult("C", "p1", { findings: [finding("C-1", "question")] }));
    const reportFile = join(results, "report.json");
    writeFileSync(reportFile, JSON.stringify({ rows: [{ importance: "low", ids: ["A-1", "C-1"] }] }));
    const { status, output } = gate(["report", "--repo", repo, "--scope", scopeFile, "--results", results, "--report", reportFile]);
    assert.equal(status, 0, output);
  });

  function checkReport(report) {
    const reportFile = join(results, "report.json");
    writeFileSync(reportFile, JSON.stringify(report));
    return gate(["report", "--scope", scopeFile, "--results", results, "--report", reportFile]);
  }

  it("takes --repo from the scope file when it is not given", () => {
    const { status, output } = gate(["results", "--scope", scopeFile, "--results", results]);
    assert.equal(status, 0, output);
  });

  it("accepts a runner that failed twice when the report lists it under not_checked_runners", () => {
    rmSync(join(results, "B-p1.json"));
    assert.match(checkReport({ rows: [] }).output, /B-p1: no result/);
    const { status, output } = checkReport({ rows: [], not_checked_runners: [{ runner: "B-p1", reason: "failed twice" }] });
    assert.equal(status, 0, output);
  });

  it("fails a finding on a file outside the change and its context", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "low", { where: { file: "src/other.js", line: 1 } })] }));
    assert.match(checkResults().output, /src\/other\.js is not a changed file or in this runner's context/);
  });

  it("fails a path that starts with ./ and a line range that runs backwards", () => {
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "low", { where: { file: "./src/total.js", line: 2 } }), finding("A-2", "low", { where: { file: "src/total.js", line: 3, end_line: 2 } })] }));
    const { output } = checkResults();
    assert.match(output, /A-1: Where file \.\/src\/total\.js is not relative to the repo root/);
    assert.match(output, /A-2: end_line 2 is before line 3/);
  });

  it("fails a finding without why and a null finding, without crashing", () => {
    writeResult(emptyResult("A", "p1", { findings: [null, finding("A-1", "low", { why: "" })] }));
    const { status, output } = checkResults();
    assert.equal(status, 1);
    assert.match(output, /not an object/);
    assert.match(output, /A-1: no why/);
  });

  it("fails a survey that returns findings, a bad resource and a bad State flow", () => {
    writeResult(emptyResult("D", "survey", { resources: [{ id: "survey", name: "x" }, { id: "r1", name: "order" }], findings: [finding("D-1", "low")] }));
    writeResult(emptyResult("D", "r1", { findings: [finding("D-1", "low", { state_flow: { resource: "order", path: "x", boxes: [] } })] }));
    const { output } = checkResults();
    assert.match(output, /the survey returns no findings/);
    assert.match(output, /resource \{"id":"survey","name":"x"\} needs an id r1 and up/);
    assert.match(output, /D-r1 D-1: an auditor D finding has a State flow/);
  });

  it("fails a result file that belongs to no runner", () => {
    writeResult(emptyResult("A", "p9"));
    assert.match(checkResults().output, /A-p9\.json: no runner has this part, pass, or resource/);
  });

  it("fails a report row that merges findings on different files, has no ids or a bad importance", () => {
    writeResult(emptyResult("D", "survey", { resources: [{ id: "r1", name: "order" }] }));
    writeResult(emptyResult("D", "r1", { findings: [finding("D-1", "low", { where: { file: "src/other.js", line: 1 }, state_flow: { resource: "order", path: null, boxes: [] } })] }));
    writeResult(emptyResult("A", "p1", { findings: [finding("A-1", "low")] }));
    const { output } = checkReport({ rows: [{ importance: "low", ids: ["A-1", "D-1"] }, { importance: "urgent", ids: [] }] });
    assert.match(output, /row 1: merges findings in different files/);
    assert.match(output, /row 2: no ids/);
    assert.match(output, /row 2: importance "urgent"/);
  });
});
