import { readHunks } from "./hunks.mjs";

const DEFAULT_MODE = "100644";

// One commit pair per part, chained from the merge base: the diff of a pair is exactly that part's changed lines.
// A part that only carries extra context (alsoReviews) gets the pair of each part that holds those lines.
// With onlyPart, the chain stops once that part and the parts it reviews again are built.
export function commitPerPart(git, scope, onlyPart = null) {
  const owners = ownersOf(scope);
  const wanted = onlyPart ? new Set([onlyPart, ...reviewedParts(scope, onlyPart, owners)]) : null;
  const pairs = buildChain(git, scope, wanted);
  const commits = [];
  for (const part of scope.parts) {
    if (onlyPart && part.id !== onlyPart) continue;
    if (part.units.length > 0) commits.push(pairs.get(part.id));
    for (const owner of reviewedParts(scope, part.id, owners)) commits.push({ ...pairs.get(owner), part: part.id, reviews: owner });
  }
  return commits;
}

function buildChain(git, scope, wanted) {
  const files = new Map(scope.files.filter((file) => !file.leftOut).map((file) => [file.path, new FileState(git, scope, file)]));
  return git.withTemporaryIndex((environment) => {
    git.run(["read-tree", scope.from], { environment });
    let previous = scope.from;
    const pairs = new Map();
    const remaining = wanted ? new Set(wanted) : null;
    for (const part of scope.parts) {
      if (remaining && remaining.size === 0) break;
      if (part.units.length === 0) continue;
      const touched = applyPart(part, files);
      for (const file of touched) writeFileToIndex(git, environment, file);
      const tree = git.run(["write-tree"], { environment }).trim();
      const commit = git.commitTree(tree, previous, `scope-change ${part.id}`);
      pairs.set(part.id, { part: part.id, base: previous, head: commit });
      remaining?.delete(part.id);
      previous = commit;
    }
    return pairs;
  });
}

function ownersOf(scope) {
  const owners = new Map();
  for (const part of scope.parts) for (const unit of part.units) owners.set(unit.id, part.id);
  return owners;
}

// The parts that hold the lines a part reviews again. A unit that was cut into chunks is held by the parts of its chunks.
function reviewedParts(scope, partId, owners) {
  const part = scope.parts.find((entry) => entry.id === partId);
  const result = new Set();
  for (const reference of part?.alsoReviews || []) {
    for (const [unitId, owner] of owners) if (unitId === reference || unitId.startsWith(`${reference}c`)) result.add(owner);
  }
  result.delete(partId);
  return [...result];
}

function applyPart(part, files) {
  const touched = new Set();
  for (const unit of part.units) {
    const file = files.get(unit.file);
    file.apply(unit);
    touched.add(file);
  }
  return touched;
}

class FileState {
  constructor(git, scope, file) {
    this.file = file;
    this.hunks = readHunks(git, scope.from, scope.head.sha, file);
    this.applied = this.hunks.map(() => 0);
    this.oldText = file.status === "added" ? "" : git.fileAt(scope.from, file.oldPath) || "";
    this.headText = file.status === "deleted" ? "" : git.fileAt(scope.head.sha, file.path) || "";
    this.mode = (git.modeAndBlobAt(scope.head.sha, file.path) || git.modeAndBlobAt(scope.from, file.oldPath) || { mode: DEFAULT_MODE }).mode;
  }

  apply(unit) {
    const hunk = this.hunks[unit.hunk];
    const sequenceLength = hunk.deletedLines.length + hunk.addedLines.length;
    this.applied[unit.hunk] = unit.chunk ? unit.chunk.last + 1 : sequenceLength;
  }

  isComplete() {
    return this.hunks.every((hunk, index) => this.applied[index] === hunk.deletedLines.length + hunk.addedLines.length);
  }

  hasStarted() {
    return this.applied.some((count) => count > 0);
  }

  currentText() {
    if (this.isComplete()) return this.headText;
    const oldLines = splitLines(this.oldText);
    const result = [];
    let cursor = 1;
    this.hunks.forEach((hunk, index) => {
      const copyUntil = hunk.oldCount === 0 ? hunk.oldStart : hunk.oldStart - 1;
      result.push(...oldLines.lines.slice(cursor - 1, copyUntil));
      const deletedCount = hunk.deletedLines.length;
      const removed = Math.min(this.applied[index], deletedCount);
      const added = Math.max(0, this.applied[index] - deletedCount);
      result.push(...hunk.addedLines.slice(0, added), ...hunk.deletedLines.slice(removed));
      cursor = hunk.oldCount === 0 ? hunk.oldStart + 1 : hunk.oldStart + deletedCount;
    });
    result.push(...oldLines.lines.slice(cursor - 1));
    return joinLines(result, oldLines.endsWithNewline);
  }
}

function splitLines(text) {
  if (text === "") return { lines: [], endsWithNewline: true };
  const endsWithNewline = text.endsWith("\n");
  return { lines: (endsWithNewline ? text.slice(0, -1) : text).split("\n"), endsWithNewline };
}

function joinLines(lines, endsWithNewline) {
  if (lines.length === 0) return "";
  return lines.join("\n") + (endsWithNewline ? "\n" : "");
}

function writeFileToIndex(git, environment, state) {
  const { file } = state;
  if (file.status === "renamed" && state.hasStarted()) {
    git.run(["update-index", "--force-remove", "--", file.oldPath], { environment });
  }
  if (file.status === "deleted" && state.isComplete()) {
    git.run(["update-index", "--force-remove", "--", file.path], { environment });
    return;
  }
  const blob = git.writeBlob(state.currentText());
  git.run(["update-index", "--add", "--cacheinfo", `${state.mode},${blob},${file.path}`], { environment });
}
