import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { rows } from "./generate-seed.mjs";
import { loadEmbedder, modelVersion } from "./matching-model.mjs";
import { matchText } from "../src/lib/matching.ts";

const embed = await loadEmbedder();
const sql = (value) => "'" + value.replaceAll("'", "''") + "'";
const records = [];
for (const expert of rows) {
  const text = matchText(expert);
  const hash = createHash("sha256").update(text).digest("hex");
  records.push(
    `(${sql(expert.slug)}, ${sql(hash)}, ${sql(JSON.stringify(await embed(text, "passage")))})`,
  );
}
const out = new URL("../.matching-local/embeddings.sql", import.meta.url);
writeFileSync(
  out,
  `-- Apply only to a disposable local stack. Contains vectors for fictional seed data.
insert into private.expert_embeddings (expert_id, model_version, content_hash, embedding)
select e.id, ${sql(modelVersion)}, data.content_hash, data.embedding::extensions.vector
from (values
${records.join(",\n")}
) data(slug, content_hash, embedding)
join public.experts e on e.slug = data.slug and e.published and e.is_demo
on conflict (expert_id, model_version) do update
set content_hash = excluded.content_hash, embedding = excluded.embedding;
`,
);
console.log(`Generated ${records.length} fictional embeddings: ${out.pathname}`);
