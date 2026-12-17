const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

export function readHunks(git, fromSha, headSha, file) {
  const paths = file.oldPath && file.oldPath !== file.path ? [file.oldPath, file.path] : [file.path];
  const changed = parseHunks(git.run(["diff", "-M", "-U0", fromSha, headSha, "--", ...paths]));
  const withFunctions = parseHunks(git.run(["diff", "-M", "-W", fromSha, headSha, "--", ...paths]));
  return changed.map((hunk, index) => ({ ...hunk, index, function: enclosingFunction(hunk, withFunctions) }));
}

export function parseHunks(diffText) {
  const hunks = [];
  let current = null;
  for (const line of diffText.split("\n")) {
    const header = HUNK_HEADER.exec(line);
    if (line.startsWith("diff --git ")) {
      current = null;
    } else if (header) {
      current = startHunk(header);
      hunks.push(current);
    } else if (current && line.startsWith("-")) {
      current.deletedLines.push(line.slice(1));
      current.oldSideLines.push(line.slice(1));
    } else if (current && line.startsWith("+")) {
      current.addedLines.push(line.slice(1));
      current.newSideLines.push(line.slice(1));
    } else if (current && line.startsWith(" ")) {
      current.oldSideLines.push(line.slice(1));
      current.newSideLines.push(line.slice(1));
    }
  }
  return hunks;
}

function startHunk(header) {
  return {
    oldStart: Number(header[1]),
    oldCount: header[2] === undefined ? 1 : Number(header[2]),
    newStart: Number(header[3]),
    newCount: header[4] === undefined ? 1 : Number(header[4]),
    deletedLines: [],
    addedLines: [],
    oldSideLines: [],
    newSideLines: [],
  };
}

function enclosingFunction(hunk, functionHunks) {
  const side = hunk.newCount > 0 ? "new" : "old";
  const start = side === "new" ? hunk.newStart : hunk.oldStart;
  const count = side === "new" ? hunk.newCount : hunk.oldCount;
  const container = functionHunks.find((candidate) => contains(candidate, side, start, count));
  if (!container) return { side, start, end: start + Math.max(count, 1) - 1, firstLine: "", bytes: 0 };
  const containerStart = side === "new" ? container.newStart : container.oldStart;
  const containerCount = side === "new" ? container.newCount : container.oldCount;
  return {
    side,
    start: containerStart,
    end: containerStart + Math.max(containerCount, 1) - 1,
    firstLine: firstLineOf(container, side),
    bytes: (side === "new" ? container.newSideLines : container.oldSideLines).reduce((total, line) => total + line.length + 1, 0),
  };
}

function contains(candidate, side, start, count) {
  const candidateStart = side === "new" ? candidate.newStart : candidate.oldStart;
  const candidateCount = side === "new" ? candidate.newCount : candidate.oldCount;
  return start >= candidateStart && start + Math.max(count, 1) - 1 <= candidateStart + Math.max(candidateCount, 1) - 1;
}

function firstLineOf(container, side) {
  const lines = side === "new" ? container.newSideLines : container.oldSideLines;
  return lines.find((line) => line.trim() !== "") || "";
}

export function changedLineCount(hunk) {
  return hunk.deletedLines.length + hunk.addedLines.length;
}
