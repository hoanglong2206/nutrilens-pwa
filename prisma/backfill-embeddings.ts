import { PrismaClient } from "@prisma/client";
import {
  cosineSimilarity,
  embedTextsBatch,
  formatVectorSqlLiteral,
} from "../src/server/infrastructure/ai/gemini-embedding.adapter";
import { decryptSecret } from "../src/server/infrastructure/security/crypto";

const prisma = new PrismaClient();
const BATCH_SIZE = 25;
const BACKFILL_TIMEOUT_MS = 15_000;

interface RuntimeBackfillConfig {
  apiKey: string;
  embeddingModel: string;
  similarityThreshold: number;
}

async function loadBackfillConfigFromDb(): Promise<RuntimeBackfillConfig> {
  const sysRows = await prisma.$queryRawUnsafe<
    Array<{
      embeddingProvider: string;
      embeddingModel: string;
      vectorSimilarityThreshold: number;
    }>
  >(
    `SELECT "embeddingProvider", "embeddingModel", "vectorSimilarityThreshold" FROM "SystemConfig" WHERE id = 'default' LIMIT 1;`,
  );

  const embeddingModel = sysRows[0]?.embeddingModel || "gemini-embedding-001";
  const similarityThreshold = Number.isFinite(
    Number(sysRows[0]?.vectorSimilarityThreshold),
  )
    ? Number(sysRows[0]!.vectorSimilarityThreshold)
    : 0.85;

  const provRows = await prisma.$queryRawUnsafe<
    Array<{ encryptedApiKey: string | null }>
  >(
    `SELECT "encryptedApiKey" FROM "AiProviderConfig" WHERE provider = 'gemini' LIMIT 1;`,
  );

  const encrypted = provRows[0]?.encryptedApiKey;
  if (!encrypted) {
    throw new Error(
      "Hệ thống chưa cấu hình AI API Key cho Google Gemini trong bảng AiProviderConfig. Vui lòng thiết lập tại trang Quản trị (/admin/ai-providers).",
    );
  }

  const apiKey = decryptSecret(encrypted);
  return { apiKey, embeddingModel, similarityThreshold };
}

async function ensureHnswIndexes(): Promise<void> {
  console.log("Ensuring idempotent pgvector HNSW indexes...");
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS food_catalog_embedding_hnsw_idx
      ON "FoodCatalog"
      USING hnsw (embedding vector_cosine_ops)
      WITH (m = 16, ef_construction = 64);
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS user_food_catalog_embedding_hnsw_idx
      ON "UserFoodCatalog"
      USING hnsw (embedding vector_cosine_ops)
      WITH (m = 16, ef_construction = 64);
  `);
  console.log("HNSW indexes ready.");
}

async function backfillFoodCatalog(
  cfg: RuntimeBackfillConfig,
  force: boolean,
): Promise<Map<string, number[]>> {
  const model = cfg.embeddingModel;
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      id: string;
      nameVi: string;
      category: string;
      foodGroup: string;
      hasEmbedding: boolean;
      embeddingModel: string | null;
    }>
  >(`
    SELECT
      id,
      "nameVi",
      category,
      "foodGroup"::text AS "foodGroup",
      (embedding IS NOT NULL) AS "hasEmbedding",
      "embeddingModel"
    FROM "FoodCatalog"
    ORDER BY "nameVi" ASC;
  `);

  const targetRows = force
    ? rows
    : rows.filter((r) => !r.hasEmbedding || r.embeddingModel !== model);

  console.log(
    `FoodCatalog total: ${rows.length} | Need embedding: ${targetRows.length} (model: ${model})`,
  );

  const generatedByName = new Map<string, number[]>();

  for (let i = 0; i < targetRows.length; i += BATCH_SIZE) {
    const batch = targetRows.slice(i, i + BATCH_SIZE);
    const texts = batch.map((r) => r.nameVi);

    let vectors = await embedTextsBatch(texts, {
      apiKey: cfg.apiKey,
      model,
      timeoutMs: BACKFILL_TIMEOUT_MS,
    });
    if (!vectors) {
      console.warn(`Retrying batch ${i / BATCH_SIZE + 1}...`);
      vectors = await embedTextsBatch(texts, {
        apiKey: cfg.apiKey,
        model,
        timeoutMs: BACKFILL_TIMEOUT_MS,
      });
    }

    if (!vectors) {
      throw new Error(
        `Không thể sinh embedding cho batch ${i / BATCH_SIZE + 1}. Kiểm tra API Key và model "${model}" tại /admin/ai-providers.`,
      );
    }

    for (let j = 0; j < batch.length; j += 1) {
      const literal = formatVectorSqlLiteral(vectors[j]);
      await prisma.$executeRawUnsafe(
        `UPDATE "FoodCatalog" SET embedding = $1::vector, "embeddingModel" = $2, "updatedAt" = NOW() WHERE id = $3`,
        literal,
        model,
        batch[j].id,
      );
      generatedByName.set(batch[j].nameVi, vectors[j]);
    }

    console.log(
      `Embedded ${Math.min(i + batch.length, targetRows.length)}/${targetRows.length} items.`,
    );
  }

  return generatedByName;
}

interface ProbePair {
  kind: "SYNONYM" | "CONFUSABLE";
  query: string;
  targetName: string;
  fallbackTargetNames?: readonly string[];
}

const VERIFICATION_PAIRS: readonly ProbePair[] = [
  {
    kind: "SYNONYM",
    query: "sườn nướng",
    targetName: "Sườn cốt lết nướng",
  },
  {
    kind: "SYNONYM",
    query: "cơm tấm",
    targetName: "Cơm tấm trắng",
  },
  {
    kind: "SYNONYM",
    query: "trứng chiên",
    targetName: "Trứng gà ốp la",
    fallbackTargetNames: ["Trứng ốp la", "Trứng chiên hành"],
  },
  {
    kind: "CONFUSABLE",
    query: "bánh mì ốp la",
    targetName: "Bánh mì thịt chả",
  },
  {
    kind: "CONFUSABLE",
    query: "cơm gà luộc",
    targetName: "Cơm gà xối mỡ",
    fallbackTargetNames: ["Cơm gà xối mỡ (bỏ da)"],
  },
];

async function runVerificationTable(
  cfg: RuntimeBackfillConfig,
  generatedByName: Map<string, number[]>,
): Promise<void> {
  console.log(
    `\n=== Kiểm chứng Cosine Similarity (ngưỡng DB: ${cfg.similarityThreshold}) ===`,
  );

  const uniqueQueries = [...new Set(VERIFICATION_PAIRS.map((p) => p.query))];
  const queryVectors = await embedTextsBatch(uniqueQueries, {
    apiKey: cfg.apiKey,
    model: cfg.embeddingModel,
    timeoutMs: BACKFILL_TIMEOUT_MS,
  });

  if (!queryVectors) {
    console.warn("Bỏ qua bảng kiểm chứng vì không gọi được Gemini Embedding.");
    return;
  }

  const queryVecMap = new Map<string, number[]>();
  uniqueQueries.forEach((q, idx) => queryVecMap.set(q, queryVectors[idx]));

  const dbRows = await prisma.$queryRawUnsafe<
    Array<{ nameVi: string; embeddingText: string }>
  >(`
    SELECT "nameVi", embedding::text AS "embeddingText"
    FROM "FoodCatalog"
    WHERE embedding IS NOT NULL;
  `);

  const dbVecMap = new Map<string, number[]>();
  for (const row of dbRows) {
    if (generatedByName.has(row.nameVi)) {
      dbVecMap.set(row.nameVi, generatedByName.get(row.nameVi)!);
      continue;
    }
    const cleaned = row.embeddingText.trim().replace(/^\[|\]$/g, "");
    const nums = cleaned.split(",").map((v) => Number.parseFloat(v));
    if (nums.length === 768 && nums.every(Number.isFinite)) {
      dbVecMap.set(row.nameVi, nums);
    }
  }

  const tableRows: Array<{
    Loai: string;
    Query: string;
    MucTieuDB: string;
    Similarity: string;
    DanhGia: string;
  }> = [];

  for (const pair of VERIFICATION_PAIRS) {
    const qVec = queryVecMap.get(pair.query);
    const resolvedName =
      [pair.targetName, ...(pair.fallbackTargetNames ?? [])].find((name) =>
        dbVecMap.has(name),
      ) ?? pair.targetName;
    const tVec = dbVecMap.get(resolvedName);

    if (!qVec || !tVec) {
      tableRows.push({
        Loai: pair.kind,
        Query: pair.query,
        MucTieuDB: `${resolvedName} (chưa có)`,
        Similarity: "N/A",
        DanhGia: "MISSING",
      });
      continue;
    }

    const sim = cosineSimilarity(qVec, tVec);
    const passed =
      pair.kind === "SYNONYM"
        ? sim >= cfg.similarityThreshold
        : sim < cfg.similarityThreshold;

    tableRows.push({
      Loai: pair.kind,
      Query: pair.query,
      MucTieuDB: resolvedName,
      Similarity: sim.toFixed(4),
      DanhGia: passed ? "PASS" : "CHECK_THRESHOLD",
    });
  }

  console.table(tableRows);
}

async function main() {
  const force = process.argv.includes("--force");
  const cfg = await loadBackfillConfigFromDb();
  await ensureHnswIndexes();
  const generated = await backfillFoodCatalog(cfg, force);
  await runVerificationTable(cfg, generated);
  console.log("Backfill embeddings completed!");
}

main()
  .catch((error) => {
    console.error("Backfill error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
