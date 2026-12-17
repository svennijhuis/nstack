const BORDER_LINES = 20;
const BYTES_PER_LINE_ESTIMATE = 80;
const DIFF_CONTEXT_LINES_ESTIMATE = 16;
const SMALLEST_CHUNK_BYTES = 4000;
const SMALLEST_RELATION_SLICE_BYTES = 2000;
const WHOLE_FUNCTION_SHARE = 1 / 3;

export function unitsOfFile(file) {
  return file.hunks.map((hunk) => ({
    id: `${file.path}#h${hunk.index + 1}`,
    file: file.path,
    hunk: hunk.index,
    chunk: null,
    old: lineRange(hunk.oldStart, hunk.deletedLines.length),
    new: lineRange(hunk.newStart, hunk.addedLines.length),
    changedLines: hunk.deletedLines.length + hunk.addedLines.length,
    sequenceBytes: [...hunk.deletedLines, ...hunk.addedLines].map((line) => line.length + 2),
    hunkShape: { oldStart: hunk.oldStart, newStart: hunk.newStart, deleted: hunk.deletedLines.length, added: hunk.addedLines.length },
    function: hunk.function,
    relations: hunk.relations,
  }));
}

function lineRange(start, count) {
  return count > 0 ? [start, start + count - 1] : null;
}

export function splitIntoParts(modules, budget) {
  const builder = new PartBuilder(budget);
  for (const module of modules) builder.addModule(module);
  builder.flush();
  return builder.parts;
}

class PartBuilder {
  constructor(budget) {
    this.budget = budget;
    this.parts = [];
    this.current = emptyPart();
  }

  addModule(module) {
    if (this.costWith(module.files.flatMap((file) => file.units), module.files) <= this.budget) {
      this.addWhole(module.files);
      return;
    }
    this.flush();
    for (const file of module.files) this.addFile(file);
    this.flush();
  }

  addWhole(files) {
    const units = files.flatMap((file) => file.units);
    if (this.costWith(units, files, this.current) > this.budget) this.flush();
    for (const unit of units) addUnit(this.current, unit, files.find((file) => file.path === unit.file), this.budget);
  }

  addFile(file) {
    if (this.costWith(file.units, [file]) <= this.budget) {
      this.addWhole([file]);
      return;
    }
    this.flush();
    for (const unit of file.units) this.placeUnit(unit, file);
    this.flush();
  }

  placeUnit(unit, file) {
    const withoutRelations = fixedContextCost({ ...unit, relations: [] }, file, this.budget);
    const ownRoom = this.budget - withoutRelations - SMALLEST_CHUNK_BYTES - DIFF_CONTEXT_LINES_ESTIMATE * BYTES_PER_LINE_ESTIMATE;
    const spreadRoom = Math.max(this.budget - withoutRelations, SMALLEST_RELATION_SLICE_BYTES);
    const [ownRelations, ...spreadRelations] = sliceRelations(unit.relations, ownRoom, spreadRoom);
    const fittedUnit = { ...unit, relations: ownRelations };
    if (this.costWith([fittedUnit], [file]) <= this.budget) {
      if (this.costWith([fittedUnit], [file], this.current) > this.budget) this.flush();
      addUnit(this.current, fittedUnit, file, this.budget);
    } else {
      this.flush();
      for (const chunk of chunksOf(fittedUnit, this.budget - fixedContextCost(fittedUnit, file, this.budget))) {
        addUnit(this.current, chunk, file, this.budget);
        this.flush();
      }
    }
    for (const relations of spreadRelations) this.addRelationPart(fittedUnit, relations, file);
  }

  addRelationPart(unit, relations, file) {
    this.flush();
    addContext(this.current, { ...unit, relations }, file, this.budget);
    this.current.alsoReviews.push(unit.id);
    this.flush();
  }

  costWith(units, files, base = emptyPart()) {
    const trial = clonePart(base);
    for (const unit of units) addUnit(trial, unit, files.find((file) => file.path === unit.file), this.budget);
    return trial.bytes;
  }

  flush() {
    if (this.current.units.length === 0 && this.current.alsoReviews.length === 0) return;
    this.parts.push({ id: `p${this.parts.length + 1}`, ...this.current });
    this.current = emptyPart();
  }
}

function emptyPart() {
  return { units: [], alsoReviews: [], context: { functions: [], borders: [], relations: [], imports: [] }, bytes: 0 };
}

function clonePart(part) {
  return structuredClone(part);
}

function addUnit(part, unit, file, budget) {
  part.units.push(unitReference(unit));
  part.bytes += diffBytes(unit);
  addContext(part, unit, file, budget);
}

function addContext(part, unit, file, budget) {
  addFunction(part, unit, budget);
  if (unit.chunk) addBorders(part, unit);
  for (const relation of unit.relations) {
    const key = `${relation.kind}:${relation.name}`;
    if (part.context.relations.some((existing) => existing.key === key && existing.slice === relation.slice)) continue;
    part.context.relations.push({ key, ...relation });
    part.bytes += relation.bytes;
  }
  if (file && !part.context.imports.some((entry) => entry.file === file.path)) {
    part.context.imports.push({ file: file.path, lines: file.imports });
    part.bytes += file.importBytes;
  }
}

function addFunction(part, unit, budget) {
  const span = unit.function;
  const whole = span.bytes <= budget * WHOLE_FUNCTION_SHARE;
  const key = `${unit.file}:${span.side}:${span.start}`;
  if (part.context.functions.some((existing) => existing.key === key)) return;
  part.context.functions.push({ key, file: unit.file, side: span.side, start: span.start, end: span.end, firstLine: span.firstLine, whole });
  part.bytes += whole ? span.bytes : span.firstLine.length + 1;
}

function addBorders(part, unit) {
  const range = unit.new || unit.old;
  const side = unit.new ? "new" : "old";
  part.context.borders.push({ file: unit.file, side, start: Math.max(1, range[0] - BORDER_LINES), end: range[1] + BORDER_LINES, readOnly: true });
  part.bytes += 2 * BORDER_LINES * BYTES_PER_LINE_ESTIMATE;
}

function diffBytes(unit) {
  return unit.sequenceBytes.reduce((total, bytes) => total + bytes, 0) + DIFF_CONTEXT_LINES_ESTIMATE * BYTES_PER_LINE_ESTIMATE;
}

function fixedContextCost(unit, file, budget) {
  const part = emptyPart();
  addContext(part, unit, file, budget);
  return part.bytes + 2 * BORDER_LINES * BYTES_PER_LINE_ESTIMATE;
}

function sliceRelations(relations, firstSliceBudget, laterSliceBudget) {
  const slices = [[]];
  let sliceBytes = 0;
  const budgetOf = (index) => (index === 0 ? Math.max(firstSliceBudget, 0) : laterSliceBudget);
  for (const relation of relations) {
    for (const piece of piecesOf(relation, laterSliceBudget)) {
      if (sliceBytes + piece.bytes > budgetOf(slices.length - 1) && (slices[slices.length - 1].length > 0 || slices.length === 1)) {
        slices.push([]);
        sliceBytes = 0;
      }
      slices[slices.length - 1].push({ ...piece, slice: slices.length });
      sliceBytes += piece.bytes;
    }
  }
  return slices;
}

function piecesOf(relation, sliceBudget) {
  if (relation.bytes <= sliceBudget) return [relation];
  const pieces = [];
  let hits = [];
  let bytes = 0;
  for (const hit of relation.hits) {
    const hitBytes = hit.file.length + hit.text.length + 12;
    if (bytes + hitBytes > sliceBudget && hits.length > 0) {
      pieces.push({ ...relation, hits, bytes });
      hits = [];
      bytes = 0;
    }
    hits.push(hit);
    bytes += hitBytes;
  }
  pieces.push({ ...relation, hits, bytes });
  return pieces;
}

function chunksOf(unit, chunkBudget) {
  const limit = chunkBudget - DIFF_CONTEXT_LINES_ESTIMATE * BYTES_PER_LINE_ESTIMATE;
  const boundaries = [];
  let start = 0;
  let bytes = 0;
  unit.sequenceBytes.forEach((lineBytes, position) => {
    if (bytes + lineBytes > limit && position > start) {
      boundaries.push([start, position - 1]);
      start = position;
      bytes = 0;
    }
    bytes += lineBytes;
  });
  boundaries.push([start, unit.sequenceBytes.length - 1]);
  return boundaries.map(([first, last], index) => chunkUnit(unit, first, last, index + 1, boundaries.length));
}

function chunkUnit(unit, first, last, number, total) {
  const deleted = unit.hunkShape.deleted;
  const oldPositions = [first, Math.min(last, deleted - 1)];
  const newPositions = [Math.max(first, deleted) - deleted, last - deleted];
  return {
    ...unit,
    id: `${unit.id}c${number}`,
    chunk: { number, of: total, first, last },
    old: oldPositions[0] <= oldPositions[1] ? [unit.hunkShape.oldStart + oldPositions[0], unit.hunkShape.oldStart + oldPositions[1]] : null,
    new: newPositions[0] <= newPositions[1] ? [unit.hunkShape.newStart + newPositions[0], unit.hunkShape.newStart + newPositions[1]] : null,
    changedLines: last - first + 1,
    sequenceBytes: unit.sequenceBytes.slice(first, last + 1),
  };
}

function unitReference(unit) {
  return { id: unit.id, file: unit.file, hunk: unit.hunk, chunk: unit.chunk, old: unit.old, new: unit.new, changedLines: unit.changedLines };
}

export function coverageMap(parts) {
  return parts.flatMap((part) => part.units.map((unit) => ({ unit: unit.id, file: unit.file, old: unit.old, new: unit.new, lines: unit.changedLines, part: part.id })));
}
