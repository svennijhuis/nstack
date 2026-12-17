import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "..", "scope-change.mjs");
const FIXED_IDENTITY = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@localhost", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@localhost" };

class FixtureRepo {
  constructor() {
    this.directory = mkdtempSync(join(tmpdir(), "scope-change-test-"));
    this.git("init", "-q", "-b", "main");
  }

  git(...args) {
    return execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd: this.directory, encoding: "utf8", env: { ...process.env, ...FIXED_IDENTITY } });
  }

  write(path, content) {
    mkdirSync(dirname(join(this.directory, path)), { recursive: true });
    writeFileSync(join(this.directory, path), content);
  }

  commit(message) {
    this.git("add", "-A");
    this.git("commit", "-q", "-m", message);
  }

  scope(...args) {
    return runScript(["change", "--repo", this.directory, ...args]);
  }

  remove() {
    rmSync(this.directory, { recursive: true, force: true });
  }
}

function runScript(args) {
  const outFile = join(mkdtempSync(join(tmpdir(), "scope-change-out-")), "out.json");
  try {
    execFileSync("node", [SCRIPT, ...args, "--out", outFile], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, document: JSON.parse(readFileSync(outFile, "utf8")) };
  } catch (error) {
    return { status: error.status, stderr: String(error.stderr) };
  }
}

function functionLines(name, bodyLines) {
  return [`function ${name}(input) {`, ...bodyLines.map((line) => `  ${line}`), "}"].join("\n");
}

function linesCoveredByParts(document) {
  const covered = new Map();
  for (const entry of document.coverage) {
    for (const side of ["old", "new"]) {
      if (!entry[side]) continue;
      for (let line = entry[side][0]; line <= entry[side][1]; line += 1) {
        const key = `${entry.file}:${side}:${line}`;
        assert.ok(!covered.has(key), `line ${key} is in two parts`);
        covered.set(key, entry.part);
      }
    }
  }
  return covered;
}

function changedLinesOf(repo, from, to, file) {
  const path = file.path;
  const diff = repo.git("diff", "-M", "-U0", from, to, "--", ...new Set([file.oldPath, file.path]));
  const lines = [];
  let oldLine = 0;
  let newLine = 0;
  for (const text of diff.split("\n")) {
    const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (header) {
      oldLine = Number(header[1]);
      newLine = Number(header[2]);
    } else if (text.startsWith("-") && !text.startsWith("---")) {
      lines.push(`${path}:old:${oldLine}`);
      oldLine += 1;
    } else if (text.startsWith("+") && !text.startsWith("+++")) {
      lines.push(`${path}:new:${newLine}`);
      newLine += 1;
    }
  }
  return lines;
}

describe("scope-change change", () => {
  const repo = new FixtureRepo();

  before(() => {
    for (let index = 1; index <= 60; index += 1) repo.write(`src/feature${index % 6}/file${index}.js`, `${functionLines(`work${index}`, ["return input;"])}\n`);
    repo.write("src/core/total.js", `${functionLines("computeTotal", ["return input * 2;"])}\n`);
    repo.write("src/billing/charge.js", "import { computeTotal } from '../core/total.js';\nexport const charge = (order) => computeTotal(order);\n");
    repo.write("src/orders/place.js", "import { computeTotal } from '../core/total.js';\nexport const place = (order) => computeTotal(order) + 1;\n");
    repo.write("src/elsewhere/other.js", "function computeTotal(items) { return items.length; }\nexport const count = (items) => computeTotal(items);\n");
    repo.write("src/big/huge.js", `${functionLines("huge", Array.from({ length: 3000 }, (_, line) => `const value${line} = input + ${line};`))}\n`);
    repo.write("src/old-name.js", `${functionLines("renamed", ["return 1;"])}\n`);
    repo.write("src/café/menu.js", `${functionLines("menu", ["return 'soup';"])}\n`);
    repo.write("src/util/log.js", `${functionLines("logEvent", ["return input;"])}\n`);
    for (let index = 1; index <= 300; index += 1) repo.write(`src/callers/caller${index}.js`, `import { logEvent } from '../util/log.js';\nexport const call${index} = () => logEvent('event number ${index} from a caller with a long enough line to take some room');\n`);
    repo.write("package-lock.json", "{}\n");
    repo.commit("base");
    repo.git("checkout", "-q", "-b", "change");
    for (let index = 1; index <= 60; index += 1) repo.write(`src/feature${index % 6}/file${index}.js`, `${functionLines(`work${index}`, ["return input + 1;"])}\n`);
    repo.write("src/core/total.js", `${functionLines("computeTotal", ["return input * 3;"])}\n`);
    repo.write("src/util/log.js", `${functionLines("logEvent", ["return String(input);"])}\n`);
    repo.write("src/big/huge.js", `${functionLines("huge", Array.from({ length: 3000 }, (_, line) => `const value${line} = input - ${line};`))}\n`);
    repo.git("mv", "src/old-name.js", "src/new-name.js");
    repo.write("src/new-name.js", `${functionLines("renamed", ["return 2;"])}\n`);
    repo.write("src/café/menu.js", `${functionLines("menu", ["return 'stew';"])}\n`);
    repo.write("dist/bundle.min.js", "var a=1;\n");
    repo.write("src/generated/api.js", "// @generated by a tool\nexport const api = 1;\n");
    repo.write("package-lock.json", "{\"lockfileVersion\": 3}\n");
    repo.commit("change");
  });

  after(() => repo.remove());

  it("reviews all 60 small files, none dropped", () => {
    const { document } = repo.scope("--base", "main", "--part-bytes", "20000");
    const reviewed = document.files.filter((file) => !file.leftOut).map((file) => file.path);
    for (let index = 1; index <= 60; index += 1) assert.ok(reviewed.includes(`src/feature${index % 6}/file${index}.js`));
    assert.equal(document.totals.linesInParts, document.totals.changedLines);
  });

  it("puts every changed line of every reviewed file in exactly one part", () => {
    const { document } = repo.scope("--base", "main", "--part-bytes", "20000");
    const covered = linesCoveredByParts(document);
    for (const file of document.files.filter((entry) => !entry.leftOut)) {
      for (const key of changedLinesOf(repo, "main", "change", file)) assert.ok(covered.has(key), `${key} is in no part`);
    }
  });

  it("names the lockfile, the minified bundle, and the generated file, and leaves only those out", () => {
    const { document } = repo.scope("--base", "main");
    const leftOut = Object.fromEntries(document.files.filter((file) => file.leftOut).map((file) => [file.path, file.leftOut]));
    assert.deepEqual(leftOut, { "dist/bundle.min.js": "generated", "package-lock.json": "lockfile", "src/generated/api.js": "generated" });
  });

  it("keeps the renamed file and the non-ASCII path readable", () => {
    const { document } = repo.scope("--base", "main");
    const renamed = document.files.find((file) => file.path === "src/new-name.js");
    assert.equal(renamed.status, "renamed");
    assert.equal(renamed.oldPath, "src/old-name.js");
    assert.ok(document.files.some((file) => file.path === "src/café/menu.js"));
  });

  it("gives the changed function its callers from two other modules", () => {
    const { document } = repo.scope("--base", "main");
    const part = document.parts.find((candidate) => candidate.units.some((unit) => unit.file === "src/core/total.js"));
    const callers = part.context.relations.filter((entry) => entry.kind === "caller" && entry.name === "computeTotal").flatMap((entry) => entry.hits.map((hit) => hit.file));
    assert.ok(callers.includes("src/billing/charge.js"));
    assert.ok(callers.includes("src/orders/place.js"));
  });

  it("splits a 3000-line function into line ranges, each with the function signature and its borders", () => {
    const { document } = repo.scope("--base", "main", "--part-bytes", "20000");
    const hugeParts = document.parts.filter((part) => part.units.some((unit) => unit.file === "src/big/huge.js"));
    assert.ok(hugeParts.length > 1);
    for (const part of hugeParts) {
      assert.ok(part.units.every((unit) => unit.chunk !== null));
      assert.ok(part.context.functions.some((span) => span.file === "src/big/huge.js" && span.firstLine.startsWith("function huge")));
      assert.ok(part.context.borders.some((border) => border.file === "src/big/huge.js" && border.readOnly));
    }
  });

  it("lets every part read the lines across its borders, so a bug over a border is seen", () => {
    const { document } = repo.scope("--base", "main", "--part-bytes", "20000");
    const chunks = document.parts.flatMap((part) => part.units.filter((unit) => unit.file === "src/big/huge.js").map((unit) => ({ unit, part })));
    for (const { unit, part } of chunks) {
      const range = unit.new || unit.old;
      const border = part.context.borders.find((entry) => entry.file === unit.file);
      assert.ok(border.start < range[0] || range[0] === 1);
      assert.ok(border.end > range[1]);
    }
  });

  it("keeps every part within the budget, at small and large budgets", () => {
    for (const budget of ["8000", "12000", "20000", "60000"]) {
      const { document } = repo.scope("--base", "main", "--part-bytes", budget);
      for (const part of document.parts) assert.ok(part.bytes <= Number(budget), `${part.id} is ${part.bytes} bytes at budget ${budget}`);
      assert.equal(document.totals.linesInParts, document.totals.changedLines);
    }
  });

  it("keeps only callers that import the changed file or sit next to it", () => {
    const { document } = repo.scope("--base", "main");
    const callers = document.parts.flatMap((part) => part.context.relations.filter((entry) => entry.kind === "caller" && entry.name === "computeTotal").flatMap((entry) => entry.hits.map((hit) => hit.file)));
    assert.ok(!callers.includes("src/elsewhere/other.js"));
  });

  it("spreads 300 callers over extra parts that review the same change", () => {
    const { document } = repo.scope("--base", "main", "--part-bytes", "20000");
    const callerFiles = new Set(document.parts.flatMap((part) => part.context.relations.filter((entry) => entry.name === "logEvent" && entry.kind === "caller").flatMap((entry) => entry.hits.map((hit) => hit.file))));
    assert.equal(callerFiles.size, 300);
    const logUnit = document.coverage.find((entry) => entry.file === "src/util/log.js").unit;
    assert.ok(document.parts.some((part) => part.alsoReviews.includes(logUnit)));
  });

  it("gives a part that only reviews lines again the commit pair of the part that holds them, also with --part", () => {
    const scopeFile = join(mkdtempSync(join(tmpdir(), "scope-change-scope-")), "scope.json");
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--part-bytes", "20000", "--out", scopeFile]);
    const scope = JSON.parse(readFileSync(scopeFile, "utf8"));
    const extra = scope.parts.find((part) => part.units.length === 0 && part.alsoReviews.length > 0);
    const owner = scope.parts.find((part) => part.units.some((unit) => unit.id === extra.alsoReviews[0] || unit.id.startsWith(`${extra.alsoReviews[0]}c`)));
    const all = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile]).document.commits;
    const ownerPair = all.find((entry) => entry.part === owner.id && !entry.reviews);
    const only = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile, "--part", extra.id]).document.commits;
    assert.ok(only.length > 0);
    assert.deepEqual(only.find((entry) => entry.reviews === owner.id), { part: extra.id, base: ownerPair.base, head: ownerPair.head, reviews: owner.id });
    const ownerOnly = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile, "--part", owner.id]).document.commits;
    assert.deepEqual(ownerOnly.find((entry) => !entry.reviews), ownerPair);
  });

  it("gives auditor D the state hints and auditor F one pass per touched module", () => {
    const { document } = repo.scope("--base", "main");
    assert.ok(Array.isArray(document.auditors.D.stateHints));
    const modules = document.auditors.F.passes.map((pass) => pass.module);
    assert.ok(modules.includes("src/core"));
    assert.ok(modules.includes("src/big"));
  });

  it("refuses a ref that starts with a dash", () => {
    const result = repo.scope("--base", "--output=/tmp/x");
    assert.equal(result.status, 2);
  });

  it("exits 10 when nothing changed", () => {
    const result = runScript(["change", "--repo", repo.directory, "--base", "change", "--head", "change"]);
    assert.equal(result.status, 10);
  });
});

describe("scope-change commits", () => {
  const repo = new FixtureRepo();

  before(() => {
    repo.write("src/a.js", `${functionLines("alpha", Array.from({ length: 400 }, (_, line) => `const a${line} = ${line};`))}\n`);
    repo.write("src/b.js", `${functionLines("beta", ["return 1;"])}\n`);
    repo.write("src/gone.js", "export const gone = 1;\n");
    repo.commit("base");
    repo.git("checkout", "-q", "-b", "change");
    repo.write("src/a.js", `${functionLines("alpha", Array.from({ length: 400 }, (_, line) => `const a${line} = ${line} + 1;`))}\n`);
    repo.write("src/b.js", `${functionLines("beta", ["return 2;"])}\n`);
    repo.write("src/new.js", "export const fresh = 1;\n");
    repo.git("rm", "-q", "src/gone.js");
    repo.commit("change");
  });

  after(() => repo.remove());

  it("chains one commit per part, and the last one has the same tree as the head", () => {
    const scopeFile = join(mkdtempSync(join(tmpdir(), "scope-change-scope-")), "scope.json");
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--part-bytes", "8000", "--out", scopeFile]);
    const { document } = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile]);
    assert.ok(document.commits.length > 1);
    const last = document.commits[document.commits.length - 1].head;
    assert.equal(repo.git("rev-parse", `${last}^{tree}`), repo.git("rev-parse", "change^{tree}"));
  });

  it("gives each part commit exactly the changed lines of that part", () => {
    const scopeFile = join(mkdtempSync(join(tmpdir(), "scope-change-scope-")), "scope.json");
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--part-bytes", "8000", "--out", scopeFile]);
    const scope = JSON.parse(readFileSync(scopeFile, "utf8"));
    const { document } = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile]);
    for (const commit of document.commits.filter((entry) => !entry.reviews)) {
      const part = scope.parts.find((candidate) => candidate.id === commit.part);
      const expected = part.units.reduce((total, unit) => total + unit.changedLines, 0);
      const numstat = repo.git("diff", "--numstat", commit.base, commit.head).trim().split("\n").filter(Boolean);
      const actual = numstat.reduce((total, line) => total + Number(line.split("\t")[0]) + Number(line.split("\t")[1]), 0);
      assert.equal(actual, expected, `part ${commit.part}`);
    }
  });

  it("keeps the line numbers of the head in every part commit, so a finding points at the real line", () => {
    const scopeFile = join(mkdtempSync(join(tmpdir(), "scope-change-scope-")), "scope.json");
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--part-bytes", "8000", "--out", scopeFile]);
    const scope = JSON.parse(readFileSync(scopeFile, "utf8"));
    const { document } = runScript(["commits", "--repo", repo.directory, "--scope", scopeFile]);
    for (const commit of document.commits.filter((entry) => !entry.reviews)) {
      const diff = repo.git("diff", "-U0", commit.base, commit.head);
      const addedRanges = [...diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)]
        .filter((match) => match[2] !== "0")
        .map((match) => [Number(match[1]), Number(match[1]) + (match[2] === undefined ? 1 : Number(match[2])) - 1]);
      const expected = scope.coverage.filter((entry) => entry.part === commit.part && entry.new).map((entry) => entry.new);
      assert.deepEqual(addedRanges, expected, `part ${commit.part}`);
    }
  });
});

describe("scope-change on JavaScript", () => {
  let repo;

  before(() => {
    repo = new FixtureRepo();
    repo.write("src/shop.js", [
      "export async function loadOrders(db) {",
      "  const rows = await db.all();",
      "  const out = [];",
      "  for (const row of rows) {",
      "    out.push(row.total);",
      "  }",
      "  return out;",
      "}",
      "",
      "class Shop {",
      "  static async price(item) {",
      "    const base = item.cost;",
      "    return base * 2;",
      "  }",
      "}",
      "",
    ].join("\n"));
    repo.commit("base");
    repo.git("checkout", "-q", "-b", "change");
    repo.write("src/shop.js", readFileSync(join(repo.directory, "src/shop.js"), "utf8")
      .replace("out.push(row.total);", "out.push(row.total);\n    row.status = \"read\";")
      .replace("base * 2", "base * 3"));
    repo.commit("change");
  });

  after(() => repo.remove());

  it("finds the function around a change, not the last const line, and a method in a class", () => {
    const { document } = repo.scope("--base", "main");
    const firstLines = document.parts.flatMap((part) => part.context.functions.map((entry) => entry.firstLine));
    assert.deepEqual(firstLines, ["export async function loadOrders(db) {", "  static async price(item) {"]);
  });

  it("gives auditor D a hint for a status written in place", () => {
    const { document } = repo.scope("--base", "main");
    assert.ok(document.auditors.D.stateHints.some((hint) => hint.text === "row.status = \"read\";"), JSON.stringify(document.auditors.D.stateHints));
  });
});

describe("scope-change head", () => {
  let repo;

  before(() => {
    repo = new FixtureRepo();
    repo.write("src/a.js", "export const a = 1;\n");
    repo.commit("base");
    repo.git("checkout", "-q", "-b", "change");
    repo.write("src/a.js", "export const a = 2;\n");
    repo.write("src/b.js", "export const b = 3;\n");
    repo.commit("change");
    repo.git("checkout", "-q", "main");
  });

  after(() => repo.remove());

  it("writes the head files while another branch is checked out, and leaves the index and working tree alone", () => {
    const out = mkdtempSync(join(tmpdir(), "scope-change-head-"));
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--head", "change", "--out", join(out, "scope.json")]);
    execFileSync("node", [SCRIPT, "head", "--repo", repo.directory, "--scope", join(out, "scope.json"), "--into", join(out, "head")]);
    assert.equal(readFileSync(join(out, "head", "src/a.js"), "utf8"), "export const a = 2;\n");
    assert.equal(readFileSync(join(out, "head", "src/b.js"), "utf8"), "export const b = 3;\n");
    assert.equal(readFileSync(join(repo.directory, "src/a.js"), "utf8"), "export const a = 1;\n");
    assert.equal(repo.git("status", "--porcelain"), "");
    rmSync(out, { recursive: true, force: true });
  });

  it("includes uncommitted work for WORKTREE, and refuses a folder that is not empty", () => {
    const out = mkdtempSync(join(tmpdir(), "scope-change-head-"));
    repo.write("src/a.js", "export const a = 9;\n");
    execFileSync("node", [SCRIPT, "change", "--repo", repo.directory, "--base", "main", "--head", "WORKTREE", "--out", join(out, "scope.json")]);
    execFileSync("node", [SCRIPT, "head", "--repo", repo.directory, "--scope", join(out, "scope.json"), "--into", join(out, "head")]);
    assert.equal(readFileSync(join(out, "head", "src/a.js"), "utf8"), "export const a = 9;\n");
    assert.throws(() => execFileSync("node", [SCRIPT, "head", "--repo", repo.directory, "--scope", join(out, "scope.json"), "--into", join(out, "head")], { stdio: "pipe" }), /not empty/);
    repo.git("checkout", "--", "src/a.js");
    rmSync(out, { recursive: true, force: true });
  });
});
