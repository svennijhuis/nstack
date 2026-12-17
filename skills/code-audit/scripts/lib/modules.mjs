import { moduleOf, moduleSummary } from "./rings.mjs";

export function modulePasses(git, headSha, modules, wordIndex, budget) {
  const passes = [];
  for (const module of modules) {
    const summary = moduleSummary(git, headSha, module, wordIndex);
    const sizes = git.fileSizesAt(headSha, module === "(root)" ? ["."] : [module]).filter((file) => moduleOf(file.path) === module);
    for (const files of fileGroups(sizes, budget - contextBytes(summary))) {
      passes.push({ id: `m${passes.length + 1}`, module, files, interface: summary.interface, dependencies: summary.dependencies, dependents: summary.dependents, wholeModule: files.length === sizes.length });
    }
  }
  return passes;
}

function contextBytes(summary) {
  return [...summary.interface, ...summary.dependencies, ...summary.dependents]
    .reduce((total, entry) => total + entry.file.length + entry.text.length + 12, 0);
}

function fileGroups(sizes, groupBudget) {
  const groups = [[]];
  let groupBytes = 0;
  for (const file of sizes) {
    if (groupBytes + file.bytes > groupBudget && groups[groups.length - 1].length > 0) {
      groups.push([]);
      groupBytes = 0;
    }
    groups[groups.length - 1].push(file.path);
    groupBytes += file.bytes;
  }
  return groups.filter((group) => group.length > 0);
}

export function modulesUnder(git, headSha, pathspec) {
  return [...new Set(git.filesAt(headSha, pathspec).map(moduleOf))].sort();
}
