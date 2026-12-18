// Renders chart.mmd to chart.svg beside it with the pinned Mermaid renderer pele.
// Usage: node render-svg.mjs chart/chart.mmd "$(bash get-pele.sh)"
// The SVG keeps every mark a box has (a blue bug path border and a red box together),
// colors the arrows of each printed path, which Mermaid cannot do, and follows the
// viewer's light or dark theme. Colors follow the statechart skill of cursor/plugins.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [mmdFile, peleDir] = process.argv.slice(2);
if (!mmdFile || !peleDir) {
  console.error('usage: node render-svg.mjs chart/chart.mmd "$(bash get-pele.sh)"');
  process.exit(2);
}
const { render } = await import(pathToFileURL(path.join(peleDir, "dist", "pele.js")).href);

const source = fs.readFileSync(mmdFile, "utf8");
const lines = source.split(/\r?\n/);
const isComment = (line) => line.trim().startsWith("%%");
const arrows = lines.filter((line) => !isComment(line) && / --> /.test(line)).map((line) => line.trim());
const onPath = new Set(
  lines.filter((line) => line.startsWith("%% bugPath ")).map((line) => line.slice("%% bugPath ".length).trim()),
);

let svg = render(source, { limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 });
svg = typeof svg === "string" ? svg : svg.svg;

const edges = svg.match(/<g class="pele-edge pele-transition" data-id="edge\d+"/g) ?? [];
if (onPath.size > 0 && edges.length !== arrows.length) {
  console.error(`render-svg: ${arrows.length} arrows in ${mmdFile}, ${edges.length} in the SVG; bug path arrows not colored`);
} else {
  arrows.forEach((arrow, index) => {
    if (!onPath.has(arrow)) return;
    for (const kind of ["pele-edge pele-transition", "pele-edge-label"]) {
      svg = svg.replace(`<g class="${kind}" data-id="edge${index}"`, `<g class="${kind} bugPath" data-id="edge${index}"`);
    }
  });
}

const groups = {
  "#c3e0ff": "#1b3857",
  "#bfe3df": "#174641",
  "#e3d5ff": "#3c2e57",
  "#f0dcbf": "#573d17",
  "#ffcbe6": "#57233e",
  "#e5d9ce": "#3d3127",
  "#f0d3bf": "#573117",
};
const darkGroups = Object.entries(groups)
  .map(([light, dark]) => `  .pele rect[style*="fill:${light}"] { fill: ${dark} !important; }`)
  .join("\n");
const style = `<style>
.pele {
  --pele-bg: #ffffff; --pele-fg: #1c1c1c; --pele-muted: #656565; --pele-line: #808080;
  --pele-surface: #fcfcfc; --pele-surface-alt: #f1f1f1; --pele-border: #c9c9c9;
}
.pele .breaks rect { fill: #ffecee !important; stroke: #e72e3b !important; stroke-width: 2.5px !important; }
.pele .breaks text { fill: #cd2834 !important; }
.pele .mayBreak rect { fill: #fff3e6 !important; stroke: #e8730c !important; stroke-width: 2.5px !important; }
.pele .mayBreak text { fill: #b85a06 !important; }
.pele .bugPath rect { stroke: #1680f3 !important; stroke-width: 2.5px !important; }
.pele .breaks.bugPath rect { stroke: #e72e3b !important; }
.pele .mayBreak.bugPath rect { stroke: #e8730c !important; }
.pele .repeats rect { stroke: #9b35d6 !important; stroke-width: 2.5px !important; stroke-dasharray: 6 3; }
.pele .pele-edge.bugPath path { stroke: #1680f3 !important; stroke-width: 2.5px !important; }
.pele .pele-edge.bugPath .pele-marker { fill: #1680f3 !important; }
.pele .pele-edge-label.bugPath text { fill: #0d4ea6 !important; }
@media (prefers-color-scheme: dark) {
  .pele {
    --pele-bg: #1f1f1f; --pele-fg: #f5f5f5; --pele-muted: #acacac; --pele-line: #939393;
    --pele-surface: #121212; --pele-surface-alt: #2c2c2c; --pele-border: #4e4e4e;
  }
${darkGroups}
  .pele .legend rect { fill: #1f1f1f !important; stroke: #4e4e4e !important; }
  .pele .legend text { fill: #f5f5f5 !important; }
  .pele .breaks rect { fill: #2e2021 !important; stroke: #cf2b35 !important; }
  .pele .breaks text { fill: #ff6463 !important; }
  .pele .mayBreak rect { fill: #2e2619 !important; stroke: #d0700f !important; }
  .pele .mayBreak text { fill: #ffa257 !important; }
  .pele .bugPath rect { stroke: #116dd2 !important; }
  .pele .breaks.bugPath rect { stroke: #cf2b35 !important; }
  .pele .mayBreak.bugPath rect { stroke: #d0700f !important; }
  .pele .repeats rect { stroke: #9a3fcf !important; }
  .pele .pele-edge.bugPath path { stroke: #4c9aff !important; }
  .pele .pele-edge.bugPath .pele-marker { fill: #4c9aff !important; }
  .pele .pele-edge-label.bugPath text { fill: #9cc9ff !important; }
}
</style>`;
svg = svg.replace(/(<svg\b[^>]*>)/, `$1${style}`);

const out = path.join(path.dirname(mmdFile), path.basename(mmdFile, ".mmd") + ".svg");
fs.writeFileSync(out, svg);
console.log(`Chart: in ${out}`);
