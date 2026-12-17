import { posix } from "node:path";

const KEYWORDS = new Set([
  "if", "else", "for", "while", "do", "switch", "case", "return", "catch", "try", "finally", "throw", "new", "typeof",
  "sizeof", "await", "async", "yield", "function", "def", "func", "fn", "class", "match", "when", "elif", "with",
  "assert", "print", "super", "this", "self", "not", "and", "or", "in", "is", "lambda", "import", "from", "require",
  "defer", "go", "select", "until", "unless", "foreach", "using", "lock", "fixed", "delete", "void", "let", "const", "var",
]);
const DEFINITION_KEYWORD = /\b(?:def|function|func|fn|sub|class|interface|struct|trait|enum)\s+(?:\([^)]*\)\s*)?([A-Za-z_$][\w$]*)/;
const ASSIGNED_FUNCTION = /([A-Za-z_$][\w$]*)\s*[:=]\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/;
const SIGNATURE = /^\s*(?:[\w$<>\[\],.?*&@]+\s+)+([A-Za-z_$][\w$]*)\s*\([^;]*$/;
const CALL = /([A-Za-z_$][\w$]*)\s*\(/g;
const IMPORT_LINE = /^\s*(?:import\b|from\s+\S+\s+import\b|#\s*include\b|using\s+[\w.]+\s*;|use\s+[\w:\\]+|require\b|package\s+[\w.]+|@import\b)|\brequire\s*\(|\bimport\s*\(/;
const STATE_PATH = /(migrat|schema|model|entit|repositor|\bdao\b|prisma|\.sql$)/i;
const STATE_WRITE = /\b(INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|UPSERT|MERGE\s+INTO)\b|(\.|\b)(save|insert|update|upsert|delete|destroy|create|bulkCreate|persist|merge|remove|setStatus|setState|transition)\s*\(|\.(status|state|phase|stage)\s*=(?!=)/i;
const EXPORT_LINE = /^\s*(export\b|module\.exports|exports\.|pub\s|public\s)|^(def|class|func|function|fn)\s+[A-Za-z]/;
const SHORTEST_NAME = 3;
const CODE_EXTENSIONS = new Set([
  "js", "mjs", "cjs", "jsx", "ts", "mts", "cts", "tsx", "vue", "svelte", "py", "rb", "go", "rs", "java", "kt", "kts", "scala",
  "groovy", "cs", "fs", "vb", "c", "h", "cc", "cpp", "cxx", "hpp", "hh", "m", "mm", "swift", "php", "pl", "pm", "lua", "dart",
  "ex", "exs", "erl", "hrl", "clj", "cljs", "hs", "ml", "mli", "r", "jl", "sh", "bash", "zsh", "ps1", "sql", "tf", "sol", "zig", "nim",
]);

export function isCode(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 && CODE_EXTENSIONS.has(name.slice(dot + 1).toLowerCase());
}

export function definedNames(hunk) {
  const lines = [hunk.function.firstLine, ...hunk.addedLines, ...hunk.deletedLines];
  const names = new Set();
  for (const line of lines) {
    const name = nameDefinedOn(line);
    if (name) names.add(name);
  }
  return [...names];
}

function nameDefinedOn(line) {
  for (const pattern of [DEFINITION_KEYWORD, ASSIGNED_FUNCTION]) {
    const match = pattern.exec(line);
    if (match && isUsableName(match[1])) return match[1];
  }
  return signatureName(line);
}

function signatureName(line) {
  const firstWord = line.trim().split(/[\s(]/, 1)[0];
  if (KEYWORDS.has(firstWord) || line.includes("=")) return null;
  const match = SIGNATURE.exec(line);
  return match && isUsableName(match[1]) ? match[1] : null;
}

function isUsableName(name) {
  return !KEYWORDS.has(name) && name.length >= SHORTEST_NAME;
}

export function calledNames(hunk, ownNames) {
  const names = new Set();
  for (const line of hunk.addedLines) {
    for (const match of line.matchAll(CALL)) {
      const name = match[1];
      if (!KEYWORDS.has(name) && !ownNames.includes(name) && name.length >= SHORTEST_NAME) names.add(name);
    }
  }
  return [...names];
}

export class WordIndex {
  constructor(git, headSha) {
    this.git = git;
    this.headSha = headSha;
    this.hitsByWord = new Map();
    this.importsByFile = new Map();
  }

  hits(word) {
    if (!this.hitsByWord.has(word)) this.hitsByWord.set(word, this.git.wordHits(this.headSha, word));
    return this.hitsByWord.get(word);
  }

  callersOf(name, ownFile, ownSpan) {
    return this.hits(name).filter((hit) => isCode(hit.file) && !nameDefinedOn(hit.text) && !insideSpan(hit, ownFile, ownSpan) && this.canReach(hit.file, ownFile));
  }

  definitionsOf(name, callingFile) {
    return this.hits(name).filter((hit) => isCode(hit.file) && nameDefinedOn(hit.text) === name && this.canReach(callingFile, hit.file));
  }

  canReach(fromFile, toFile) {
    if (fromFile === toFile || posix.dirname(fromFile) === posix.dirname(toFile)) return true;
    const names = [fileStem(toFile), posix.basename(posix.dirname(toFile))].filter((name) => name && name !== "." && name !== "index");
    return this.importsOf(fromFile).some((entry) => names.some((name) => new RegExp(`(^|[^\\w$])${escapeRegExp(name)}([^\\w$]|$)`).test(entry.text)));
  }

  importsOf(file) {
    if (!this.importsByFile.has(file)) this.importsByFile.set(file, importLines(this.git.fileAt(this.headSha, file) || ""));
    return this.importsByFile.get(file);
  }
}

function fileStem(path) {
  const name = posix.basename(path);
  const dot = name.indexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function insideSpan(hit, file, span) {
  return hit.file === file && span.side === "new" && hit.line >= span.start && hit.line <= span.end;
}

export function importLines(content) {
  return content.split("\n").flatMap((text, index) => (IMPORT_LINE.test(text) ? [{ line: index + 1, text: text.trim() }] : []));
}

export function stateHints(file, hunks) {
  const hints = [];
  if (STATE_PATH.test(file.path)) hints.push({ file: file.path, line: null, text: "path names stored state" });
  for (const hunk of hunks) {
    hunk.addedLines.forEach((text, offset) => {
      if (STATE_WRITE.test(text)) hints.push({ file: file.path, line: hunk.newStart + offset, text: text.trim() });
    });
  }
  return hints;
}

export function moduleOf(path) {
  const directory = posix.dirname(path);
  return directory === "." ? "(root)" : directory;
}

export function moduleSummary(git, headSha, module, wordIndex) {
  const files = git.filesAt(headSha, module === "(root)" ? ["."] : [module]).filter((file) => moduleOf(file) === module);
  const interfaceLines = [];
  const dependencies = [];
  for (const file of files) {
    const content = git.fileAt(headSha, file) || "";
    content.split("\n").forEach((text, index) => {
      if (EXPORT_LINE.test(text)) interfaceLines.push({ file, line: index + 1, text: text.trim() });
    });
    dependencies.push(...importLines(content).map((entry) => ({ file, ...entry })));
  }
  return { module, files, interface: interfaceLines, dependencies, dependents: dependentsOf(module, wordIndex) };
}

function dependentsOf(module, wordIndex) {
  if (module === "(root)") return [];
  const folderName = posix.basename(module);
  return wordIndex.hits(folderName).filter((hit) => IMPORT_LINE.test(hit.text) && moduleOf(hit.file) !== module);
}

export function byteSize(entries) {
  return entries.reduce((total, entry) => total + (entry.file || "").length + String(entry.text || "").length + 12, 0);
}
