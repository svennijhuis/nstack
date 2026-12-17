#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `Usage: check-installed.mjs [--folder <skills folder>]... [--list <external-skills.md>] [--source-base <url>] [--json]
       check-installed.mjs --prereqs

Checks each row of external-skills.md: installed (every file matches the pinned commit), missing, or differs.
--folder        a skills folder to look in, in order (default: ~/.claude/skills, then .claude/skills)
--source-base   where the repos live (default: https://github.com)
--prereqs       checks the tools nstack skills need: git, Node.js, a JDK 17 or newer, gh, curl

Exit status: 0 every row installed (or every required tool found), 1 a row is missing or differs (or a required tool is missing), 2 usage or a bad row.`;
const EXIT_ALL_GOOD = 0;
const EXIT_SOMETHING_TO_DO = 1;
const EXIT_USAGE = 2;
const DEFAULT_LIST = join(dirname(fileURLToPath(import.meta.url)), "..", "external-skills.md");
const FULL_COMMIT = /^[0-9a-f]{40}$/;
const COLUMNS = ["Name", "Used by", "Source repo", "Folder", "Commit", "URL"];

class UsageError extends Error {}

function main(argv) {
  try {
    const options = parseOptions(argv);
    if (options.prereqs) return reportPrerequisites();
    const rows = readRows(options.list);
    const states = rows.map((row) => stateOf(row, options));
    printStates(states, options.json);
    return states.every((state) => state.state === "installed") ? EXIT_ALL_GOOD : EXIT_SOMETHING_TO_DO;
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    process.stderr.write(`${error.message}\n\n${USAGE}\n`);
    return EXIT_USAGE;
  } finally {
    cleanFetches();
  }
}

function parseOptions(args) {
  const options = { folders: [], list: DEFAULT_LIST, sourceBase: "https://github.com", json: false, prereqs: false };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (flag === "--json") options.json = true;
    else if (flag === "--prereqs") options.prereqs = true;
    else if (["--folder", "--list", "--source-base"].includes(flag)) setOption(options, flag, args[(index += 1)]);
    else throw new UsageError(flag === "--help" || flag === "-h" ? "help" : `unknown option: ${flag}`);
  }
  if (options.folders.length === 0) options.folders = [join(homedir(), ".claude", "skills"), join(".claude", "skills")];
  return options;
}

function setOption(options, flag, value) {
  if (value === undefined) throw new UsageError(`${flag} needs a value`);
  if (flag === "--folder") options.folders.push(value);
  if (flag === "--list") options.list = value;
  if (flag === "--source-base") options.sourceBase = value.replace(/\/$/, "");
}

function readRows(listPath) {
  if (!existsSync(listPath)) throw new UsageError(`no list at ${listPath}`);
  const lines = readFileSync(listPath, "utf8").split("\n");
  const tableLines = lines.map((text, index) => ({ text: text.trim(), line: index + 1 })).filter(({ text }) => text.startsWith("|"));
  const [header, , ...body] = tableLines;
  if (!header || cellsOf(header.text).join("|") !== COLUMNS.join("|")) throw new UsageError(`${listPath}: the table does not have the columns ${COLUMNS.join(", ")}`);
  return body.map(({ text, line }) => rowOf(cellsOf(text), line, listPath));
}

function cellsOf(text) {
  return text.slice(1, -1).split("|").map((cell) => cell.trim().replace(/^`|`$/g, ""));
}

function rowOf(cells, line, listPath) {
  const row = Object.fromEntries(COLUMNS.map((column, index) => [column, cells[index] || ""]));
  const missing = COLUMNS.filter((column) => !row[column]);
  if (missing.length > 0) throw new UsageError(`${listPath}:${line}: the row has no ${missing.join(", ")}`);
  if (!FULL_COMMIT.test(row.Commit)) throw new UsageError(`${listPath}:${line}: ${row.Commit} is not a full 40-character commit`);
  return { name: row.Name, repo: row["Source repo"], folder: row.Folder, commit: row.Commit, line };
}

function stateOf(row, options) {
  const installed = options.folders.map((folder) => join(folder, row.name)).find((folder) => existsSync(join(folder, "SKILL.md")));
  if (!installed) return { ...row, state: "missing", action: "install", target: join(options.folders[0], row.name) };
  let pinned;
  try {
    pinned = pinnedFolder(row, options.sourceBase);
  } catch (error) {
    return { ...row, state: "cannot check", action: "fetch failed: check the network, then run again", target: installed, differences: [String(error.stderr || error.message).trim()] };
  }
  const differences = differingFiles(pinned, installed);
  return differences.length === 0
    ? { ...row, state: "installed", action: "none", target: installed }
    : { ...row, state: "differs", action: "show the diff, ask", target: installed, differences };
}

const fetches = new Map();

function pinnedFolder(row, sourceBase) {
  const key = `${row.repo}@${row.commit}:${row.folder}`;
  if (!fetches.has(key)) fetches.set(key, fetchFolder(`${sourceBase}/${row.repo}.git`, row.commit, row.folder));
  return join(fetches.get(key), row.folder);
}

function fetchFolder(url, commit, folder) {
  const checkout = mkdtempSync(join(tmpdir(), "nstack-pinned-"));
  const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { stdio: ["ignore", "pipe", "pipe"] });
  git("init", "-q");
  git("remote", "add", "origin", url);
  git("sparse-checkout", "set", folder);
  git("fetch", "-q", "--depth", "1", "origin", commit);
  git("checkout", "-q", "FETCH_HEAD");
  return checkout;
}

function cleanFetches() {
  for (const checkout of fetches.values()) rmSync(checkout, { recursive: true, force: true });
  fetches.clear();
}

function differingFiles(expectedFolder, actualFolder) {
  const expected = filesUnder(expectedFolder);
  const actual = filesUnder(actualFolder);
  const differences = [];
  for (const file of new Set([...expected.keys(), ...actual.keys()])) {
    if (!actual.has(file)) differences.push(`${file}: missing here`);
    else if (!expected.has(file)) differences.push(`${file}: not in the pinned commit`);
    else if (!expected.get(file).equals(actual.get(file))) differences.push(`${file}: content differs`);
  }
  return differences.sort();
}

function filesUnder(folder) {
  const files = new Map();
  const walk = (directory) => {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) walk(path);
      else files.set(relative(folder, path), readFileSync(path));
    }
  };
  if (existsSync(folder)) walk(folder);
  return files;
}

function printStates(states, asJson) {
  if (asJson) {
    process.stdout.write(`${JSON.stringify(states, null, 2)}\n`);
    return;
  }
  const lines = ["| Name | State | Action | Folder |", "| --- | --- | --- | --- |"];
  for (const state of states) lines.push(`| ${state.name} | ${state.state} | ${state.action} | ${state.target} |`);
  for (const state of states.filter((entry) => entry.differences)) lines.push("", `${state.name} ${state.state}:`, ...state.differences.map((difference) => `- ${difference}`));
  const count = (name) => states.filter((state) => state.state === name).length;
  lines.push("", `installed: ${count("installed")}, missing: ${count("missing")}, differs: ${count("differs")}, cannot check: ${count("cannot check")}`);
  process.stdout.write(`${lines.join("\n")}\n`);
}

const PREREQUISITES = [
  { tool: "git", required: true, neededBy: "every skill that reads a change", version: ["git", ["--version"]], ok: () => true },
  { tool: "node", required: true, neededBy: "code-audit, security-diff-review, architecture, tech-design scripts", version: ["node", ["--version"]], ok: (text) => majorVersion(text) >= 18 },
  { tool: "javac", required: false, neededBy: "check-state-flow (17 or newer; scripts/get-jdk.sh downloads one)", version: ["javac", ["-version"]], ok: (text) => majorVersion(text) >= 17 },
  { tool: "gh", required: false, neededBy: "code-audit and security-diff-review on a pull request", version: ["gh", ["--version"]], ok: () => true },
  { tool: "curl", required: false, neededBy: "check-state-flow's JDK download", version: ["curl", ["--version"]], ok: () => true },
];

function majorVersion(text) {
  const match = /(\d+)(?:\.\d+)*/.exec(text);
  return match ? Number(match[1]) : 0;
}

function reportPrerequisites() {
  const lines = ["| Tool | Found | Version | Needed by |", "| --- | --- | --- | --- |"];
  let missingRequired = false;
  for (const prerequisite of PREREQUISITES) {
    const version = versionOf(prerequisite);
    const found = version !== null && prerequisite.ok(version);
    if (!found && prerequisite.required) missingRequired = true;
    lines.push(`| ${prerequisite.tool} | ${found ? "yes" : prerequisite.required ? "no (required)" : "no"} | ${version ?? "-"} | ${prerequisite.neededBy} |`);
  }
  process.stdout.write(`${lines.join("\n")}\n`);
  return missingRequired ? EXIT_SOMETHING_TO_DO : EXIT_ALL_GOOD;
}

function versionOf({ version: [command, args] }) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error || result.status !== 0) return null;
  return `${result.stdout}${result.stderr}`.split("\n").find((line) => line.trim() !== "")?.trim().slice(0, 40) ?? null;
}

process.exitCode = main(process.argv.slice(2));
