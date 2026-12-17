import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SAFE_REF = /^[A-Za-z0-9._\/@{}^~:+-]+$/;
const FIXED_COMMIT_IDENTITY = {
  GIT_AUTHOR_NAME: "scope-change",
  GIT_AUTHOR_EMAIL: "scope-change@localhost",
  GIT_AUTHOR_DATE: "2000-01-01T00:00:00Z",
  GIT_COMMITTER_NAME: "scope-change",
  GIT_COMMITTER_EMAIL: "scope-change@localhost",
  GIT_COMMITTER_DATE: "2000-01-01T00:00:00Z",
};
const MAX_OUTPUT_BYTES = 1024 * 1024 * 1024;

export class GitError extends Error {}

export class Git {
  constructor(repoDirectory) {
    this.repoDirectory = repoDirectory;
  }

  run(args, { input, environment, allowFailure = false } = {}) {
    try {
      return execFileSync("git", ["-c", "core.quotePath=false", ...args], {
        cwd: this.repoDirectory,
        input,
        env: { ...process.env, ...environment },
        encoding: "utf8",
        maxBuffer: MAX_OUTPUT_BYTES,
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch (error) {
      if (allowFailure) return null;
      throw new GitError(`git ${args.join(" ")} failed: ${(error.stderr || error.message).trim()}`);
    }
  }

  topLevel() {
    return this.run(["rev-parse", "--show-toplevel"]).trim();
  }

  commitOf(ref) {
    refuseUnsafeRef(ref);
    const sha = this.run(["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`], { allowFailure: true });
    if (!sha) throw new GitError(`not a commit: ${ref}`);
    return sha.trim();
  }

  firstExistingCommit(refs) {
    for (const ref of refs) {
      const sha = this.run(["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`], { allowFailure: true });
      if (sha) return { ref, sha: sha.trim() };
    }
    throw new GitError(`no base found; tried ${refs.join(", ")}. Pass --base`);
  }

  mergeBase(baseSha, headSha) {
    const sha = this.run(["merge-base", baseSha, headSha], { allowFailure: true });
    return sha ? sha.trim() : null;
  }

  snapshotOfWorkingTree() {
    return this.withTemporaryIndex((environment) => {
      this.run(["read-tree", "HEAD"], { environment });
      this.run(["add", "-A", "--", ":/"], { environment });
      const tree = this.run(["write-tree"], { environment }).trim();
      return this.commitTree(tree, this.commitOf("HEAD"), "working tree");
    });
  }

  commitTree(tree, parentSha, message) {
    return this.run(["commit-tree", tree, "-p", parentSha, "-m", message], { environment: FIXED_COMMIT_IDENTITY }).trim();
  }

  withTemporaryIndex(work) {
    const folder = mkdtempSync(join(tmpdir(), "scope-change-index-"));
    try {
      return work({ GIT_INDEX_FILE: join(folder, "index") });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }

  fileAt(sha, path) {
    return this.run(["show", `${sha}:${path}`], { allowFailure: true });
  }

  modeAndBlobAt(sha, path) {
    const line = this.run(["ls-tree", sha, "--", path]).trim();
    if (!line) return null;
    const [mode, , blob] = line.split(/\s+/);
    return { mode, blob };
  }

  writeBlob(content) {
    return this.run(["hash-object", "-w", "--stdin"], { input: content }).trim();
  }

  fileSizesAt(sha, pathspec) {
    return this.run(["ls-tree", "-r", "-l", "-z", sha, "--", ...pathspec]).split("\0").filter(Boolean).map((entry) => {
      const [meta, path] = entry.split("\t");
      const size = meta.trim().split(/\s+/)[3];
      return { path, bytes: size === "-" ? 0 : Number(size) };
    });
  }

  filesAt(sha, pathspec) {
    return this.run(["ls-tree", "-r", "-z", "--name-only", sha, "--", ...pathspec]).split("\0").filter(Boolean);
  }

  wordHits(sha, word) {
    const output = this.run(["grep", "-n", "-I", "-w", "-F", "-e", word, sha, "--"], { allowFailure: true }) || "";
    return output.split("\n").filter(Boolean).map((line) => parseGrepLine(line, sha));
  }
}

function parseGrepLine(line, sha) {
  const rest = line.slice(sha.length + 1);
  const firstColon = rest.indexOf(":");
  const secondColon = rest.indexOf(":", firstColon + 1);
  return {
    file: rest.slice(0, firstColon),
    line: Number(rest.slice(firstColon + 1, secondColon)),
    text: rest.slice(secondColon + 1),
  };
}

export function refuseUnsafeRef(ref) {
  if (ref.startsWith("-") || !SAFE_REF.test(ref)) throw new GitError(`refused ref: ${JSON.stringify(ref)}`);
}
