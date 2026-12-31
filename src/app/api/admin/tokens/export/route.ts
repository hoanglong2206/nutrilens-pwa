import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import {
  adminTokensRepository,
  type TokenRangeKey,
  type TokenStatusFilter,
} from "@/server/infrastructure/repositories/admin-tokens.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const sp = request.nextUrl.searchParams;
    const range: TokenRangeKey = sp.get("range") === "30d" ? "30d" : "7d";
    const model = sp.get("model") || "all";
    const rawStatus = sp.get("status");
    const status: TokenStatusFilter =
      rawStatus === "ok" || rawStatus === "error" ? rawStatus : "all";

    const data = await adminTokensRepository.listLogs({
      range,
      model,
      status,
      page: 1,
      limit: 100,
    });

    const header = [
      "ID",
      "Thời gian",
      "Người dùng",
      "Món nhận diện",
      "Provider",
      "Model",
      "Input Tokens",
      "Output Tokens",
      "Embedding Tokens",
      "Tổng Tokens",
      "Chi phí (USD)",
      "Độ trễ (ms)",
      "Chuẩn hóa",
      "Trạng thái HTTP",
      "Fallback",
    ];

    const rows = data.logs.map((log) =>
      [
        log.id,
        log.createdAt,
        log.userName,
        log.mealTitle,
        log.provider,
        log.modelId,
        log.inputTokens,
        log.outputTokens,
        log.embeddingTokens,
        log.totalTokens,
        log.estimatedCostUsd.toFixed(6),
        log.latencyMs,
        log.groundingSummary,
        log.statusCode,
        log.usedFallbackModel ? "Có" : "Không",
      ]
        .map(csvCell)
        .join(","),
    );

    const csv = `\uFEFF${[header.map(csvCell).join(","), ...rows].join("\r\n")}`;
    const filename = `nutrilens-token-logs-${range}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
