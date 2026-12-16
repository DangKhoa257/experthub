import { createServer } from "node:http";
import { loadEmbedder, modelVersion } from "./matching-model.mjs";

const port = Number(process.env.EXPERTHUB_MATCHING_PORT);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("Set EXPERTHUB_MATCHING_PORT to a local port.");
const embed = await loadEmbedder();
let busy = false;
createServer(async (request, reply) => {
  if (
    request.method !== "POST" ||
    request.url !== "/embed" ||
    request.headers.origin ||
    request.headers["content-type"] !== "application/json"
  ) {
    reply.writeHead(404).end();
    return;
  }
  if (busy) {
    reply.writeHead(503).end();
    return;
  }
  busy = true;
  try {
    let body = "";
    for await (const chunk of request.setEncoding("utf8")) {
      body += chunk;
      if (body.length > 2048) throw new Error("Request too large");
    }
    const { query } = JSON.parse(body);
    if (typeof query !== "string" || query.length === 0 || query.length > 300)
      throw new Error("Invalid query");
    const vector = await embed(query, "query");
    reply
      .writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" })
      .end(JSON.stringify({ model: modelVersion, vector }));
  } catch {
    reply.writeHead(400).end();
  } finally {
    busy = false;
  }
}).listen(port, "127.0.0.1", () =>
  console.log(`Local embedding worker listening on 127.0.0.1:${port}`),
);
