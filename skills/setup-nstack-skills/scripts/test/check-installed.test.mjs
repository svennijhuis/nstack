import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
  let repoPath;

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
    repoPath = repo;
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

  function freshInstall() {
    const folder = mkdtempSync(join(root, "fresh-"));
    cpSync(join(repoPath, "skills", "alpha"), join(folder, "alpha"), { recursive: true });
    return folder;
  }

  function runIn(folder) {
    return check(["--list", list, "--folder", folder, "--source-base", `file://${sources}`]);
  }

  it("ignores .DS_Store, and reports a broken link and a changed executable bit without crashing", () => {
    writeList([["alpha", "skills/alpha"]]);
    const folder = freshInstall();
    writeFileSync(join(folder, "alpha", ".DS_Store"), "finder");
    assert.match(runIn(folder).output, /\| alpha \| installed \|/);
    symlinkSync(join(folder, "nowhere"), join(folder, "alpha", "link.md"));
    chmodSync(join(folder, "alpha", "SKILL.md"), 0o755);
    const { status, output } = runIn(folder);
    assert.equal(status, 1);
    assert.match(output, /- link.md: cannot read: broken link/);
    assert.match(output, /- SKILL.md: executable here, not in the pinned commit/);
  });

  it("calls a folder without SKILL.md in the way differs, not missing", () => {
    writeList([["beta", "skills/beta"]]);
    const folder = freshInstall();
    mkdirSync(join(folder, "beta"));
    writeFileSync(join(folder, "beta", "notes.md"), "mine\n");
    const { output } = runIn(folder);
    assert.match(output, /\| beta \| differs \| a folder without SKILL.md is in the way/);
  });

  it("calls a row with a wrong folder or repo cannot check, and leaves no temporary folder", () => {
    const before = readdirSync(tmpdir()).filter((name) => name.startsWith("nstack-pinned-")).length;
    writeList([["alpha", "skills/nope"]]);
    assert.match(runIn(freshInstall()).output, /\| alpha \| cannot check \| fix the Folder column/);
    writeFileSync(list, "| Name | Used by | Source repo | Folder | Commit | URL |\n| --- | --- | --- | --- | --- | --- |\n" + `| beta | test | acme/none | skills/beta | ${commit} | https://example.test |\n`);
    assert.match(runIn(freshInstall()).output, /\| beta \| cannot check \| fetch failed/);
    assert.equal(readdirSync(tmpdir()).filter((name) => name.startsWith("nstack-pinned-")).length, before);
  });

  it("refuses a table without a separator line and a name that leaves the skills folder", () => {
    writeFileSync(list, `| Name | Used by | Source repo | Folder | Commit | URL |\n| alpha | test | acme/skills | skills/alpha | ${commit} | https://example.test |\n`);
    assert.match(run().output, /is not a \| --- \| separator/);
    writeList([["../alpha", "skills/alpha"]]);
    const { status, output } = run();
    assert.equal(status, 2);
    assert.match(output, /name "..\/alpha" is not a plain folder name/);
  });

  it("reads only the first table, and prints help with exit 0", () => {
    writeList([["alpha", "skills/alpha"]]);
    writeFileSync(list, `${"# Pinned skills\n\n"}${firstTableText()}\n\n## Other\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n`);
    assert.notEqual(runIn(freshInstall()).status, 2);
    assert.equal(check(["--help"]).status, 0);
  });

  function firstTableText() {
    return `| Name | Used by | Source repo | Folder | Commit | URL |\n| --- | --- | --- | --- | --- | --- |\n| alpha | test | acme/skills | skills/alpha | ${commit} | https://example.test |`;
  }
});
