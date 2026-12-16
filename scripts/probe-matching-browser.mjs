import { createServer } from "node:http";
import { createReadStream, statSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const dependency = ".matching-local/node_modules";
const weightRoot = "Xenova/multilingual-e5-small";
const paths = new Map([
  ["/model.mjs", `${dependency}/@huggingface/transformers/dist/transformers.min.js`],
  ...["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"].map(
    (file) => [`/weights/${weightRoot}/${file}`, `.matching-local/models/${weightRoot}/${file}`],
  ),
  ...["", ".asyncify", ".jsep", ".jspi"].flatMap((variant) =>
    ["mjs", "wasm"].map((extension) => {
      const file = `ort-wasm-simd-threaded${variant}.${extension}`;
      return [`/ort/${file}`, `${dependency}/onnxruntime-web/dist/${file}`];
    }),
  ),
]);
const contentTypes = {
  js: "text/javascript",
  mjs: "text/javascript",
  wasm: "application/wasm",
  json: "application/json",
};
const server = createServer((request, response) => {
  if (request.url === "/") {
    response.setHeader("Content-Type", "text/html");
    response.end("<!doctype html><title>Local E5 WASM measurement</title>");
    return;
  }
  const file = paths.get(request.url);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "Content-Length": statSync(file).size,
    "Content-Type": contentTypes[file.split(".").at(-1)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: ["--enable-precise-memory-info"] });
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await page.goto(origin);
  const report = await page.evaluate(async () => {
    const start = performance.now();
    const { env, pipeline } = await import("/model.mjs");
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.localModelPath = "/weights/";
    env.useBrowserCache = false;
    env.backends.onnx.wasm.wasmPaths = "/ort/";
    env.backends.onnx.wasm.numThreads = 1;
    const model = await pipeline("feature-extraction", "Xenova/multilingual-e5-small", {
      dtype: "q8",
      device: "wasm",
    });
    const query = "query: SQL joins làm dashboard doanh thu đếm một đơn thành nhiều dòng";
    const options = { pooling: "mean", normalize: true, truncation: true, max_length: 128 };
    const first = await model(query, options);
    const coldMs = performance.now() - start;
    const warmMs = [];
    for (let i = 0; i < 5; i++) {
      const tick = performance.now();
      await model(query, options);
      warmMs.push(performance.now() - tick);
    }
    return {
      coldMs,
      warmMs,
      dimensions: first.data.length,
      transferBytes: performance
        .getEntriesByType("resource")
        .reduce((sum, item) => sum + item.encodedBodySize, 0),
      jsHeapBytes: performance.memory?.usedJSHeapSize,
      gpuApiExposed: Boolean(navigator.gpu),
    };
  });
  const output = {
    browser: browser.version(),
    platform: process.platform,
    device: "wasm",
    ...report,
  };
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(output, null, 2) + "\n");
  console.log(JSON.stringify(output, null, 2));
} finally {
  await browser.close();
  server.close();
}
