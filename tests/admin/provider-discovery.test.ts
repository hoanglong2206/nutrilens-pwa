import { afterEach, describe, expect, test } from "bun:test";
import {
  discoverProviderModels,
  normalizeGeminiModels,
} from "@/server/infrastructure/ai/provider-discovery.service";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Gemini provider model discovery", () => {
  test("keeps Vision + Embedding models and excludes image generation models", () => {
    const models = normalizeGeminiModels({
      models: [
        {
          name: "models/gemini-2.5-flash",
          displayName: "Gemini 2.5 Flash",
          inputTokenLimit: 1_048_576,
          supportedGenerationMethods: ["generateContent", "countTokens"],
        },
        {
          name: "models/gemini-3.1-flash-image",
          displayName: "Gemini 3.1 Flash Image",
          supportedGenerationMethods: ["generateContent"],
        },
        {
          name: "models/imagen-3.0-generate-002",
          displayName: "Imagen 3",
          supportedGenerationMethods: ["predict"],
        },
        {
          name: "models/gemini-embedding-001",
          displayName: "Gemini Embedding 001",
          inputTokenLimit: 2048,
          supportedGenerationMethods: ["embedContent", "countTextTokens"],
        },
        {
          name: "models/text-embedding-004",
          displayName: "Text Embedding 004",
          supportedGenerationMethods: ["batchEmbedContents"],
        },
        {
          name: "models/multimodal-image-embedding",
          displayName: "Multimodal Embedding",
          supportedGenerationMethods: ["embedContent"],
        },
        {
          name: "models/gemini-embedding-exp",
          displayName: "Gemini Embedding Exp",
          supportedGenerationMethods: [],
        },
        // Duplicate should be deduplicated
        {
          name: "models/gemini-embedding-001",
          displayName: "Gemini Embedding 001 Duplicate",
          supportedGenerationMethods: ["embedContent"],
        },
      ],
    });

    const ids = models.map((m) => m.id);
    expect(ids).toContain("gemini-2.5-flash");
    expect(ids).toContain("gemini-embedding-001");
    expect(ids).toContain("text-embedding-004");
    expect(ids).toContain("multimodal-image-embedding");
    expect(ids).toContain("gemini-embedding-exp");
    expect(ids).not.toContain("gemini-3.1-flash-image");
    expect(ids).not.toContain("imagen-3.0-generate-002");

    const vision = models.find((m) => m.id === "gemini-2.5-flash");
    expect(vision?.capabilities).toEqual(["vision", "structured_json"]);

    const embMatches = models.filter((m) => m.id === "gemini-embedding-001");
    expect(embMatches).toHaveLength(1);
    expect(embMatches[0]?.capabilities).toEqual(["embedding"]);

    const batchOnly = models.find((m) => m.id === "text-embedding-004");
    expect(batchOnly?.capabilities).toEqual(["embedding"]);
  });

  test("paginates Gemini /v1beta/models with pageSize=1000 and nextPageToken", async () => {
    const requestedUrls: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      const urlStr = typeof input === "string" ? input : input.toString();
      requestedUrls.push(urlStr);

      if (!urlStr.includes("pageToken=page2")) {
        return jsonResponse({
          models: [
            {
              name: "models/gemini-2.5-flash",
              displayName: "Gemini 2.5 Flash",
              supportedGenerationMethods: ["generateContent"],
            },
          ],
          nextPageToken: "page2",
        });
      }

      return jsonResponse({
        models: [
          {
            name: "models/gemini-embedding-001",
            displayName: "Gemini Embedding 001",
            supportedGenerationMethods: ["embedContent"],
          },
        ],
      });
    }) as typeof fetch;

    const result = await discoverProviderModels({
      provider: "gemini",
      apiKey: "test-key",
    });

    expect(result.ok).toBe(true);
    expect(requestedUrls).toHaveLength(2);
    expect(requestedUrls[0]).toContain("pageSize=1000");
    expect(requestedUrls[1]).toContain("pageToken=page2");
    expect(result.models.map((m) => m.id)).toEqual([
      "gemini-2.5-flash",
      "gemini-embedding-001",
    ]);
  });

  test("caps Gemini pagination at 5 pages", async () => {
    let listCalls = 0;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const urlStr = typeof input === "string" ? input : input.toString();
      if (urlStr.includes(":embedContent")) {
        return jsonResponse({ embedding: { values: [0.1, 0.2] } });
      }
      listCalls += 1;
      return jsonResponse({
        models: [
          {
            name: "models/gemini-2.5-flash",
            supportedGenerationMethods: ["generateContent"],
          },
        ],
        nextPageToken: `token-${listCalls}`,
      });
    }) as typeof fetch;

    const result = await discoverProviderModels({
      provider: "gemini",
      apiKey: "test-key",
    });

    expect(result.ok).toBe(true);
    expect(listCalls).toBe(5);
  });

  test("auto-probes gemini-embedding-001 and marks verified when probe succeeds", async () => {
    const requestedUrls: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      const urlStr = typeof input === "string" ? input : input.toString();
      requestedUrls.push(urlStr);

      if (urlStr.includes(":embedContent")) {
        return jsonResponse({ embedding: { values: new Array(768).fill(0.01) } });
      }

      return jsonResponse({
        models: [
          {
            name: "models/gemini-2.5-flash",
            displayName: "Gemini 2.5 Flash",
            supportedGenerationMethods: ["generateContent"],
          },
          {
            name: "models/gemini-3.1-flash-image",
            displayName: "Gemini 3.1 Flash Image",
            supportedGenerationMethods: ["generateContent"],
          },
        ],
      });
    }) as typeof fetch;

    const result = await discoverProviderModels({
      provider: "gemini",
      apiKey: "AQ.Ab8test-key",
    });

    expect(result.ok).toBe(true);
    expect(
      requestedUrls.some((u) =>
        u.includes("models/gemini-embedding-001:embedContent"),
      ),
    ).toBe(true);

    const emb = result.models.find((m) => m.id === "gemini-embedding-001");
    expect(emb).toBeDefined();
    expect(emb?.capabilities).toEqual(["embedding"]);
    expect(emb?.verifyStatus).toBe("verified");
    expect(typeof emb?.verifyLatencyMs).toBe("number");
    expect(result.models.some((m) => m.id === "gemini-3.1-flash-image")).toBe(
      false,
    );
  });

  test("keeps gemini-embedding-001 as unverified when auto-probe fails", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const urlStr = typeof input === "string" ? input : input.toString();

      if (urlStr.includes(":embedContent")) {
        return jsonResponse(
          { error: { message: "Model not permitted for this key" } },
          403,
        );
      }

      return jsonResponse({
        models: [
          {
            name: "models/gemini-2.5-flash",
            displayName: "Gemini 2.5 Flash",
            supportedGenerationMethods: ["generateContent"],
          },
        ],
      });
    }) as typeof fetch;

    const result = await discoverProviderModels({
      provider: "gemini",
      apiKey: "AQ.Ab8test-key",
    });

    expect(result.ok).toBe(true);
    const emb = result.models.find((m) => m.id === "gemini-embedding-001");
    expect(emb).toBeDefined();
    expect(emb?.capabilities).toEqual(["embedding"]);
    expect(emb?.verifyStatus).toBe("unverified");
    expect(emb?.verifyLatencyMs).toBeNull();
  });
});
