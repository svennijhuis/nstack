import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, "..", "ready-check.mjs");
const EXAMPLE = join(HERE, "..", "..", "..", "..", "examples", "tech-design", "2026-12-17-scope-change");

function readyCheck(folder) {
  try {
    return { status: 0, output: execFileSync("node", [SCRIPT, folder], { encoding: "utf8" }) };
  } catch (error) {
    return { status: error.status, output: `${error.stdout}${error.stderr}` };
  }
}

describe("ready-check", () => {
  let folder;

  beforeEach(() => {
    folder = join(mkdtempSync(join(tmpdir(), "ready-check-")), "design");
    cpSync(EXAMPLE, folder, { recursive: true });
  });

  afterEach(() => rmSync(dirname(folder), { recursive: true, force: true }));

  function edit(file, change) {
    const path = join(folder, file);
    writeFileSync(path, change(readFileSync(path, "utf8")));
  }

  it("passes the example design", () => {
    const { status, output } = readyCheck(folder);
    assert.equal(status, 0, output);
    assert.match(output, /checks 1-6: 0 failed/);
  });

  it("fails check 1 on a missing folder and a gap with a bad status", () => {
    rmSync(join(folder, "questions"), { recursive: true });
    edit("gaps.md", (text) => text.replace("| decided | Sven Nijhuis | - | - | - | Module", "| done | Sven Nijhuis | - | - | - | Module"));
    const { status, output } = readyCheck(folder);
    assert.equal(status, 1);
    assert.match(output, /1 fail: questions\/: missing/);
    assert.match(output, /1 fail: gaps.md:5: status "done"/);
  });

  it("fails check 2 when a state field has no value", () => {
    edit("state.md", (text) => text.replace("Types: none", "Types:"));
    assert.match(readyCheck(folder).output, /2 fail: state.md:5: Types has no value/);
  });

  it("fails check 3 on sections out of order", () => {
    edit("design.md", (text) => text.replace("## Decisions", "## Choices"));
    assert.match(readyCheck(folder).output, /3 fail: design.md:\d+: heading 4 is "## Choices", expected "## Decisions"/);
  });

  it("ignores a heading inside a code fence", () => {
    edit("design.md", (text) => text.replace("## Summary\n", "## Summary\n\n```markdown\n## Not a section\n```\n"));
    assert.equal(readyCheck(folder).status, 0);
  });

  it("fails check 4 on n/a without a reason, and on n/a where the size forbids it", () => {
    edit("design.md", (text) => text.replace("n/a: a script with no users or permissions of its own.", "n/a"));
    edit("design.md", (text) => text.replace(/## Alternatives\n\n[\s\S]*?\n\n## Cross-cutting/, "## Alternatives\n\nn/a: none.\n\n## Cross-cutting"));
    const { output } = readyCheck(folder);
    assert.match(output, /4 fail: design.md:\d+: n\/a without a reason/);
    assert.match(output, /4 fail: design.md:\d+: n\/a in ## Alternatives, which size small does not allow/);
  });

  it("fails check 4 on a blank section", () => {
    edit("design.md", (text) => text.replace("None.\n", ""));
    assert.match(readyCheck(folder).output, /4 fail: design.md:\d+: ## Open questions is blank/);
  });

  it("fails check 5 over the line budget", () => {
    edit("design.md", (text) => text.replace("## Summary\n", `## Summary\n${"\nmore".repeat(300)}\n`));
    assert.match(readyCheck(folder).output, /5 fail: design.md: \d+ lines, over the 300-line budget of size small/);
  });

  it("fails check 6 on an open gap", () => {
    edit("gaps.md", (text) => text.replace("| grilling | decided | Sven Nijhuis | - | - | - | No.", "| grilling | open | Sven Nijhuis | - | - | - | No."));
    assert.match(readyCheck(folder).output, /6 fail: gaps.md:7: G-003 is open: Does a review rank files and skip some\?/);
  });

  it("exits 2 for a folder that does not exist", () => {
    assert.equal(readyCheck(join(folder, "nope")).status, 2);
  });

  it("reads files with Windows line ends, a byte order mark and trailing spaces", () => {
    for (const file of ["design.md", "state.md", "gaps.md"]) edit(file, (text) => `\uFEFF${text.split("\n").map((line) => `${line}  `).join("\r\n")}`);
    const { status, output } = readyCheck(folder);
    assert.equal(status, 0, output);
  });

  it("reads escaped pipes and pipes in code as part of a cell, and only the first table as gaps", () => {
    edit("gaps.md", (text) => `${text.replace("Module, then file", "Module \\| file, `a|b`, then file")}\n## Notes\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n`);
    const { status, output } = readyCheck(folder);
    assert.equal(status, 0, output);
  });

  it("fails a gap row with missing cells and the id G-000", () => {
    edit("gaps.md", (text) => text.replace("| G-003 | Does a review rank files and skip some? | behaviour | grilling | decided | Sven Nijhuis | - | - | - | No. A one-line change can be the bug. | - |", "| G-000 | Short row | behaviour | grilling | decided |"));
    const { output } = readyCheck(folder);
    assert.match(output, /1 fail: gaps.md:7: 5 cells, expected 11/);
    assert.match(output, /1 fail: gaps.md:7: id "G-000"/);
  });

  it("ignores headings inside ~~~ and four-backtick fences", () => {
    edit("design.md", (text) => text.replace("### Overview\n", "### Overview\n\n~~~\n## Not a heading\n~~~\n\n````\n```\n### Not a subsection\n```\n````\n"));
    const { status, output } = readyCheck(folder);
    assert.equal(status, 0, output);
  });

  it("fails a bad Status, Types, date and Size, and reads fields only above the first ## heading", () => {
    edit("state.md", (text) => text.replace("Status: ready", "Status: done").replace("Types: none", "Types: api, mobile").replace("Created: 2026-12-17", "Created: 17-12-2026").replace("Size: small", "Size: toString"));
    const { output } = readyCheck(folder);
    assert.match(output, /2 fail: state.md: Status is "done"/);
    assert.match(output, /2 fail: state.md: Types is "api, mobile"/);
    assert.match(output, /2 fail: state.md: Created is "17-12-2026"/);
    assert.match(output, /2 fail: state.md: Size is "toString"/);
    assert.match(output, /5 fail: state.md: no size/);
  });

  it("fails text between Owner and the first section", () => {
    edit("design.md", (text) => text.replace(/^(Owner: .*)$/m, "$1\nReviewer: someone"));
    assert.match(readyCheck(folder).output, /2 fail: design.md:\d+: text between Owner and ## Summary/);
  });

  it("sees n/a in a list item, and does not read prose that starts with N/A as a marker", () => {
    edit("design.md", (text) => text.replace("### Overview\n\n", "### Overview\n\n- n/a\n\nN/A values in the input are kept as text.\n\n"));
    const { output } = readyCheck(folder);
    assert.match(output, /4 fail: design.md:\d+: n\/a without a reason/);
    assert.equal(output.match(/n\/a/g).length, 1, output);
  });

  it("fails checks 3 to 6 when design.md and gaps.md are missing", () => {
    rmSync(join(folder, "design.md"));
    rmSync(join(folder, "gaps.md"));
    const { output } = readyCheck(folder);
    for (const check of [3, 4, 5]) assert.match(output, new RegExp(`${check} fail: design.md: missing`));
    assert.match(output, /6 fail: gaps.md: missing/);
  });

  it("does not count blank lines at the end toward the budget", () => {
    edit("design.md", (text) => `${text}${"\n".repeat(400)}`);
    const { status, output } = readyCheck(folder);
    assert.equal(status, 0, output);
  });
});
