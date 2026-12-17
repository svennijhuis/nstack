#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { listChangedFiles } from "./lib/changed-files.mjs";
import { Git, GitError } from "./lib/git.mjs";
import { readHunks } from "./lib/hunks.mjs";
import { modulePasses, modulesUnder } from "./lib/modules.mjs";
import { commitPerPart } from "./lib/part-commits.mjs";
import { byteSize, calledNames, definedNames, importLines, isCode, moduleOf, stateHints, WordIndex } from "./lib/rings.mjs";
import { coverageMap, splitIntoParts, unitsOfFile } from "./lib/split.mjs";

const USAGE = `Usage:
  scope-change.mjs change   [--repo <dir>] [--base <ref>] [--head <ref>|WORKTREE] [--no-merge-base]
                            [--path <pathspec>]... [--part-bytes <n>] [--out <file>]
  scope-change.mjs modules  [--repo <dir>] [--head <ref>] [--path <pathspec>]... [--part-bytes <n>] [--out <file>]
  scope-change.mjs commits  --scope <file> [--repo <dir>] [--part <id>] [--out <file>]

change   every changed file, the parts every changed line is in, the context of each part, and the coverage map
modules  one pass per module (a huge module: one pass per group of files), for the architecture skill
commits  one commit per part of a scope, chained from its merge base, for build-packet.cjs

Exit status: 0 written, 10 nothing changed, 2 usage or git error.`;
const EXIT_WRITTEN = 0;
const EXIT_NOTHING_CHANGED = 10;
const EXIT_USAGE = 2;
const DEFAULT_PART_BYTES = 60000;
const DEFAULT_BASES = ["origin/HEAD", "origin/main", "origin/master", "main", "master"];
const SCOPE_VERSION = 1;

class UsageError extends Error {}

function main(argv) {
  try {
    const [command, ...rest] = argv;
    const options = parseOptions(rest);
    const result = runCommand(command, options);
    writeResult(options.out, result.document);
    return result.empty ? EXIT_NOTHING_CHANGED : EXIT_WRITTEN;
  } catch (error) {
    if (!(error instanceof UsageError || error instanceof GitError)) throw error;
    process.stderr.write(`${error.message}\n${error instanceof UsageError ? `\n${USAGE}\n` : ""}`);
    return EXIT_USAGE;
  }
}

function runCommand(command, options) {
  const git = new Git(resolve(options.repo));
  if (command === "change") return describeChange(git, options);
  if (command === "modules") return describeModules(git, options);
  if (command === "commits") return describeCommits(git, options);
  throw new UsageError(command ? `unknown command: ${command}` : "no command");
}

function parseOptions(args) {
  const options = { repo: ".", base: null, head: "HEAD", mergeBase: true, paths: [], partBytes: DEFAULT_PART_BYTES, out: null, scope: null, part: null };
  const valueFlags = { "--repo": "repo", "--base": "base", "--head": "head", "--path": "paths", "--part-bytes": "partBytes", "--out": "out", "--scope": "scope", "--part": "part" };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (flag === "--no-merge-base") options.mergeBase = false;
    else if (flag === "--help" || flag === "-h") throw new UsageError("help");
    else if (valueFlags[flag]) setOption(options, valueFlags[flag], args[(index += 1)], flag);
    else throw new UsageError(`unknown option: ${flag}`);
  }
  if (!Number.isInteger(options.partBytes) || options.partBytes < 8000) throw new UsageError("--part-bytes must be a whole number of at least 8000");
  return options;
}

function setOption(options, key, value, flag) {
  if (value === undefined) throw new UsageError(`${flag} needs a value`);
  if (key === "paths") options.paths.push(value);
  else if (key === "partBytes") options.partBytes = Number(value);
  else options[key] = value;
}

function writeResult(outPath, document) {
  const text = `${JSON.stringify(document, null, 2)}\n`;
  if (outPath) writeFileSync(outPath, text);
  else process.stdout.write(text);
}

function describeChange(git, options) {
  const { base, from, head, worktree } = resolveRange(git, options);
  const pathspec = options.paths;
  const files = listChangedFiles(git, from, head.sha, pathspec).map((file) => ({ ...file, module: moduleOf(file.path) }));
  const wordIndex = new WordIndex(git, head.sha);
  const reviewed = files.filter((file) => !file.leftOut).map((file) => withContext(git, from, head.sha, file, wordIndex));
  const parts = splitIntoParts(groupByModule(reviewed), options.partBytes);
  const touchedModules = [...new Set(reviewed.map((file) => file.module))];
  const document = {
    version: SCOPE_VERSION,
    repo: git.topLevel(),
    base,
    from,
    head,
    worktree,
    pathspec,
    partBytes: options.partBytes,
    files,
    totals: totalsOf(files, parts),
    parts: parts.map(withoutKeys),
    coverage: coverageMap(parts),
    auditors: auditorPlan(git, head.sha, parts, reviewed, touchedModules, wordIndex, options.partBytes),
  };
  return { document, empty: files.length === 0 };
}

function resolveRange(git, options) {
  const base = options.base ? { ref: options.base, sha: git.commitOf(options.base) } : git.firstExistingCommit(DEFAULT_BASES);
  const worktree = options.head === "WORKTREE";
  const head = { ref: options.head, sha: worktree ? git.snapshotOfWorkingTree() : git.commitOf(options.head) };
  const from = options.mergeBase ? git.mergeBase(base.sha, head.sha) || base.sha : base.sha;
  return { base, from, head, worktree };
}

function withContext(git, from, headSha, file, wordIndex) {
  const hunks = readHunks(git, from, headSha, file).map((hunk) => ({ ...hunk, relations: relationsOf(hunk, file, wordIndex) }));
  const content = file.status === "deleted" ? "" : git.fileAt(headSha, file.path) || "";
  const imports = isCode(file.path) ? importLines(content) : [];
  return { ...file, hunks, units: [], imports, importBytes: byteSize(imports) };
}

function relationsOf(hunk, file, wordIndex) {
  if (!isCode(file.path)) return [];
  const ownNames = definedNames(hunk);
  const callers = ownNames.map((name) => relation("caller", name, wordIndex.callersOf(name, file.path, hunk.function)));
  const callees = calledNames(hunk, ownNames).map((name) => relation("callee", name, wordIndex.definitionsOf(name, file.path)));
  return [...callers, ...callees].filter((entry) => entry.hits.length > 0);
}

function relation(kind, name, hits) {
  return { kind, name, hits, bytes: byteSize(hits) };
}

function groupByModule(reviewed) {
  const modules = new Map();
  for (const file of reviewed) {
    if (!modules.has(file.module)) modules.set(file.module, { module: file.module, files: [] });
    modules.get(file.module).files.push({ ...file, units: unitsOfFile(file) });
  }
  return [...modules.values()];
}

function totalsOf(files, parts) {
  const reviewed = files.filter((file) => !file.leftOut);
  const leftOut = files.filter((file) => file.leftOut);
  return {
    changedFiles: files.length,
    reviewedFiles: reviewed.length,
    leftOutFiles: leftOut.length,
    changedLines: reviewed.reduce((total, file) => total + file.added + file.deleted, 0),
    linesInParts: parts.flatMap((part) => part.units).reduce((total, unit) => total + unit.changedLines, 0),
    leftOutLines: leftOut.reduce((total, file) => total + file.added + file.deleted, 0),
    parts: parts.length,
  };
}

function withoutKeys(part) {
  const strip = (entries) => entries.map(({ key, ...entry }) => entry);
  return {
    ...part,
    context: {
      functions: strip(part.context.functions),
      borders: part.context.borders,
      relations: strip(part.context.relations),
      imports: part.context.imports,
    },
  };
}

function auditorPlan(git, headSha, parts, reviewed, touchedModules, wordIndex, budget) {
  const partIds = parts.map((part) => part.id);
  return {
    A: { parts: partIds },
    B: { parts: partIds },
    C: { parts: partIds },
    E: { parts: partIds },
    D: { runner: "one runner per stored resource; the survey lists the resources", stateHints: reviewed.flatMap((file) => stateHints(file, file.hunks)) },
    F: { passes: modulePasses(git, headSha, touchedModules, wordIndex, budget) },
  };
}

function describeModules(git, options) {
  const headSha = git.commitOf(options.head);
  const wordIndex = new WordIndex(git, headSha);
  const modules = modulesUnder(git, headSha, options.paths);
  const document = { version: SCOPE_VERSION, repo: git.topLevel(), head: { ref: options.head, sha: headSha }, pathspec: options.paths, partBytes: options.partBytes, modules, passes: modulePasses(git, headSha, modules, wordIndex, options.partBytes) };
  return { document, empty: modules.length === 0 };
}

function describeCommits(git, options) {
  if (!options.scope) throw new UsageError("commits needs --scope");
  const scope = JSON.parse(readFileSync(options.scope, "utf8"));
  const commits = commitPerPart(git, scope);
  const selected = options.part ? commits.filter((commit) => commit.part === options.part) : commits;
  if (options.part && selected.length === 0) throw new UsageError(`no part ${options.part} in ${options.scope}`);
  return { document: { scope: options.scope, commits: selected }, empty: selected.length === 0 };
}

process.exitCode = main(process.argv.slice(2));
