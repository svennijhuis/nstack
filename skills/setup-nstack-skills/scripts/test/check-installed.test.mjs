import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "..", "check-installed.mjs");
const IDENTITY = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@localhost", GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@localhost" };

function check(args) {
  try {
    return { status: 0, output: execFileSync("node", [SCRIPT, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (error) {
    return { status: error.status, output: `${error.stdout}${error.stderr}` };
  }
}

describe("check-installed", () => {
  let root;
  let sources;
  let installed;
  let list;
  let commit;

  before(() => {
    root = mkdtempSync(join(tmpdir(), "check-installed-"));
    sources = join(root, "sources");
    const repo = join(sources, "acme", "skills.git");
    mkdirSync(join(repo, "skills", "alpha", "references"), { recursive: true });
    mkdirSync(join(repo, "skills", "beta"), { recursive: true });
    writeFileSync(join(repo, "skills", "alpha", "SKILL.md"), "alpha\n");
    writeFileSync(join(repo, "skills", "alpha", "references", "more.md"), "more\n");
    writeFileSync(join(repo, "skills", "beta", "SKILL.md"), "beta\n");
    const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", env: { ...process.env, ...IDENTITY } });
    git("init", "-q");
    git("config", "uploadpack.allowAnySHA1InWant", "true");
    git("add", "-A");
    git("commit", "-q", "-m", "skills");
    commit = git("rev-parse", "HEAD").trim();
    installed = join(root, "installed");
    mkdirSync(installed);
    cpSync(join(repo, "skills", "alpha"), join(installed, "alpha"), { recursive: true });
    list = join(root, "external-skills.md");
  });

  after(() => rmSync(root, { recursive: true, force: true }));

  function writeList(rows) {
    const header = "| Name | Used by | Source repo | Folder | Commit | URL |\n| --- | --- | --- | --- | --- | --- |\n";
    writeFileSync(list, header + rows.map((row) => `| \`${row[0]}\` | test | \`acme/skills\` | \`${row[1]}\` | \`${row[2] ?? commit}\` | https://example.test |`).join("\n"));
  }

  function run() {
    return check(["--list", list, "--folder", installed, "--source-base", `file://${sources}`]);
  }

  it("calls a folder that matches the pinned commit installed, and a missing one missing", () => {
    writeList([["alpha", "skills/alpha"], ["beta", "skills/beta"]]);
    const { status, output } = run();
    assert.equal(status, 1);
    assert.match(output, /\| alpha \| installed \| none \|/);
    assert.match(output, /\| beta \| missing \| install \|/);
    assert.match(output, /installed: 1, missing: 1, differs: 0/);
  });

  it("calls a changed or extra file differs, and names it", () => {
    writeList([["alpha", "skills/alpha"]]);
    writeFileSync(join(installed, "alpha", "references", "more.md"), "edited\n");
    writeFileSync(join(installed, "alpha", "extra.md"), "extra\n");
    const { status, output } = run();
    assert.equal(status, 1);
    assert.match(output, /\| alpha \| differs \|/);
    assert.match(output, /- extra.md: not in the pinned commit/);
    assert.match(output, /- references\/more.md: content differs/);
  });

  it("refuses a row whose commit is not 40 characters", () => {
    writeList([["alpha", "skills/alpha", "abc123"]]);
    const { status, output } = run();
    assert.equal(status, 2);
    assert.match(output, /abc123 is not a full 40-character commit/);
  });
});
