import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const directory = process.argv[2] ?? "test-results/performance";
const staticRoot = ".next/static";
const assets = readdirSync(staticRoot, { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && /\.(js|css)$/.test(file.name))
  .map((file) => {
    const content = readFileSync(join(file.parentPath, file.name));
    return {
      kind: file.name.endsWith(".js") ? "js" : "css",
      raw: content.length,
      gzip: gzipSync(content).length,
    };
  });
const totals = Object.fromEntries(
  ["js", "css"].map((kind) => {
    const files = assets.filter((file) => file.kind === kind);
    return [
      kind,
      {
        count: files.length,
        rawBytes: files.reduce((sum, file) => sum + file.raw, 0),
        gzipBytes: files.reduce((sum, file) => sum + file.gzip, 0),
      },
    ];
  }),
);
const lighthouse = Object.fromEntries(
  readdirSync(directory)
    .filter((file) => file.endsWith(".json") && file !== "summary.json")
    .map((file) => {
      const name = file.slice(0, -5);
      const report = JSON.parse(readFileSync(join(directory, `${name}.json`), "utf8"));
      if (report.runtimeError || !report.categories?.performance?.score)
        throw new Error(`Invalid Lighthouse run for ${name}`);
      const metric = (id) => report.audits[id]?.numericValue;
      return [
        name,
        {
          version: report.lighthouseVersion,
          performance: Math.round(report.categories.performance.score * 100),
          accessibility: Math.round(report.categories.accessibility.score * 100),
          lcpMs: Math.round(metric("largest-contentful-paint")),
          tbtMs: Math.round(metric("total-blocking-time")),
          cls: Number(metric("cumulative-layout-shift").toFixed(3)),
          transferBytes: metric("total-byte-weight"),
          scriptTransferBytes: report.audits["resource-summary"].details.items.find(
            ({ resourceType }) => resourceType === "script",
          )?.transferSize,
        },
      ];
    }),
);
const result = JSON.stringify({ staticAssets: totals, lighthouse }, null, 2) + "\n";
writeFileSync(join(directory, "summary.json"), result);
console.log(result);
