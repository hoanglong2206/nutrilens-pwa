import { AppDomainError } from "@/server/application/http/api-response";
import {
  getSystemConfigFromDb,
  updateSystemConfig,
} from "../ai/runtime-ai-config";
import { prisma } from "../db/prisma";

export type AdminUserFilter = "all" | "pro" | "near_limit" | "locked";
export type AdminPlanTier = "personal" | "pro";
export type AdminAccountStatus = "active" | "locked";

export interface AdminUserItemDto {
  id: string;
  displayName: string;
  email: string | null;
  planTier: AdminPlanTier;
  accountStatus: AdminAccountStatus;
  allowPersonalCalibration: boolean;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  mealCount: number;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface AdminUsersResponseDto {
  kpis: {
    totalUsers: number;
    d7RetentionPct: number;
    nearLimitCount: number;
  };
  defaultMonthlyAiQuota: number;
  users: AdminUserItemDto[];
  total: number;
  page: number;
  limit: number;
  tablesReady: boolean;
}

interface RawUserRow {
  id: string;
  displayName: string;
  email: string | null;
  planTier: string | null;
  accountStatus: string | null;
  allowPersonalCalibration: boolean | null;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  mealCount: bigint | number;
  lastActiveAt: Date | null;
  createdAt: Date;
}

interface RawBaseUserRow {
  id: string;
  displayName: string;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  mealCount: bigint | number;
  updatedAt: Date;
  createdAt: Date;
}

function buildFilterClause(params: {
  q?: string;
  filter: AdminUserFilter;
}): { sql: string; values: unknown[] } {
  const clauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  const trimmed = params.q?.trim();
  if (trimmed) {
    clauses.push(
      `(p."displayName" ILIKE $${idx} OR COALESCE(p."email", '') ILIKE $${idx})`,
    );
    values.push(`%${trimmed}%`);
    idx += 1;
  }

  if (params.filter === "pro") {
    clauses.push(`p."planTier" = 'pro'`);
  } else if (params.filter === "locked") {
    clauses.push(`p."accountStatus" = 'locked'`);
  } else if (params.filter === "near_limit") {
    clauses.push(
      `p."aiCreditsLimit" > 0 AND p."aiCreditsLimit" < 999999 AND (p."aiCreditsUsed"::float / NULLIF(p."aiCreditsLimit", 0)::float) >= 0.85`,
    );
  }

  return {
    sql: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "",
    values,
  };
}

function mapPlanTier(raw: string | null | undefined): AdminPlanTier {
  return raw === "pro" ? "pro" : "personal";
}

function mapAccountStatus(raw: string | null | undefined): AdminAccountStatus {
  return raw === "locked" ? "locked" : "active";
}

export const adminUsersRepository = {
  async listUsers(params: {
    q?: string;
    filter: AdminUserFilter;
    page: number;
    limit: number;
  }): Promise<AdminUsersResponseDto> {
    const safeLimit = Math.min(100, Math.max(1, params.limit));
    const safePage = Math.max(1, params.page);
    const offset = (safePage - 1) * safeLimit;
    const systemConfig = await getSystemConfigFromDb();

    try {
      const { sql, values } = buildFilterClause({
        q: params.q,
        filter: params.filter,
      });

      const [kpiRows, countRows, rows] = await Promise.all([
        prisma.$queryRawUnsafe<
          Array<{
            totalUsers: bigint;
            active7d: bigint;
            nearLimitCount: bigint;
          }>
        >(
          `
          SELECT
            COUNT(*)::bigint AS "totalUsers",
            COUNT(*) FILTER (
              WHERE COALESCE(p."lastActiveAt", p."updatedAt") >= NOW() - INTERVAL '7 days'
                 OR EXISTS (
                   SELECT 1 FROM "MealLog" m
                   WHERE m."profileId" = p.id
                     AND m."createdAt" >= NOW() - INTERVAL '7 days'
                 )
            )::bigint AS "active7d",
            COUNT(*) FILTER (
              WHERE p."aiCreditsLimit" > 0
                AND p."aiCreditsLimit" < 999999
                AND (p."aiCreditsUsed"::float / NULLIF(p."aiCreditsLimit", 0)::float) >= 0.85
            )::bigint AS "nearLimitCount"
          FROM "Profile" p;
          `,
        ),
        prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
          `SELECT COUNT(*)::bigint AS count FROM "Profile" p ${sql};`,
          ...values,
        ),
        prisma.$queryRawUnsafe<RawUserRow[]>(
          `
          SELECT
            p.id,
            p."displayName",
            p."email",
            p."planTier",
            p."accountStatus",
            p."allowPersonalCalibration",
            p."aiCreditsUsed",
            p."aiCreditsLimit",
            (SELECT COUNT(*)::bigint FROM "MealLog" m WHERE m."profileId" = p.id) AS "mealCount",
            p."lastActiveAt",
            p."createdAt"
          FROM "Profile" p
          ${sql}
          ORDER BY COALESCE(p."lastActiveAt", p."updatedAt") DESC, p."createdAt" DESC
          LIMIT $${values.length + 1} OFFSET $${values.length + 2};
          `,
          ...values,
          safeLimit,
          offset,
        ),
      ]);

      const totalUsers = Number(kpiRows[0]?.totalUsers ?? 0);
      const active7d = Number(kpiRows[0]?.active7d ?? 0);
      const nearLimitCount = Number(kpiRows[0]?.nearLimitCount ?? 0);

      return {
        kpis: {
          totalUsers,
          d7RetentionPct:
            totalUsers > 0 ? Math.round((active7d / totalUsers) * 100) : 0,
          nearLimitCount,
        },
        defaultMonthlyAiQuota: systemConfig.defaultMonthlyAiQuota,
        users: rows.map((r) => ({
          id: r.id,
          displayName: r.displayName,
          email: r.email,
          planTier: mapPlanTier(r.planTier),
          accountStatus: mapAccountStatus(r.accountStatus),
          allowPersonalCalibration: r.allowPersonalCalibration !== false,
          aiCreditsUsed: Number(r.aiCreditsUsed),
          aiCreditsLimit: Number(r.aiCreditsLimit),
          mealCount: Number(r.mealCount),
          lastActiveAt: r.lastActiveAt
            ? new Date(r.lastActiveAt).toISOString()
            : null,
          createdAt: new Date(r.createdAt).toISOString(),
        })),
        total: Number(countRows[0]?.count ?? 0),
        page: safePage,
        limit: safeLimit,
        tablesReady: true,
      };
    } catch {
      // Fallback an toàn khi cột mới trên Profile chưa được push lên DB
      try {
        const trimmed = params.q?.trim();
        const clauses: string[] = [];
        const values: unknown[] = [];
        if (trimmed) {
          clauses.push(`p."displayName" ILIKE $1`);
          values.push(`%${trimmed}%`);
        }
        if (params.filter === "near_limit") {
          clauses.push(
            `p."aiCreditsLimit" > 0 AND p."aiCreditsLimit" < 999999 AND (p."aiCreditsUsed"::float / NULLIF(p."aiCreditsLimit", 0)::float) >= 0.85`,
          );
        } else if (params.filter === "pro" || params.filter === "locked") {
          return {
            kpis: { totalUsers: 0, d7RetentionPct: 0, nearLimitCount: 0 },
            defaultMonthlyAiQuota: systemConfig.defaultMonthlyAiQuota,
            users: [],
            total: 0,
            page: safePage,
            limit: safeLimit,
            tablesReady: false,
          };
        }
        const whereSql =
          clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

        const [kpiRows, countRows, rows] = await Promise.all([
          prisma.$queryRawUnsafe<
            Array<{
              totalUsers: bigint;
              active7d: bigint;
              nearLimitCount: bigint;
            }>
          >(
            `
            SELECT
              COUNT(*)::bigint AS "totalUsers",
              COUNT(*) FILTER (
                WHERE p."updatedAt" >= NOW() - INTERVAL '7 days'
                   OR EXISTS (
                     SELECT 1 FROM "MealLog" m
                     WHERE m."profileId" = p.id
                       AND m."createdAt" >= NOW() - INTERVAL '7 days'
                   )
              )::bigint AS "active7d",
              COUNT(*) FILTER (
                WHERE p."aiCreditsLimit" > 0
                  AND p."aiCreditsLimit" < 999999
                  AND (p."aiCreditsUsed"::float / NULLIF(p."aiCreditsLimit", 0)::float) >= 0.85
              )::bigint AS "nearLimitCount"
            FROM "Profile" p;
            `,
          ),
          prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
            `SELECT COUNT(*)::bigint AS count FROM "Profile" p ${whereSql};`,
            ...values,
          ),
          prisma.$queryRawUnsafe<RawBaseUserRow[]>(
            `
            SELECT
              p.id,
              p."displayName",
              p."aiCreditsUsed",
              p."aiCreditsLimit",
              (SELECT COUNT(*)::bigint FROM "MealLog" m WHERE m."profileId" = p.id) AS "mealCount",
              p."updatedAt",
              p."createdAt"
            FROM "Profile" p
            ${whereSql}
            ORDER BY p."updatedAt" DESC
            LIMIT $${values.length + 1} OFFSET $${values.length + 2};
            `,
            ...values,
            safeLimit,
            offset,
          ),
        ]);

        const totalUsers = Number(kpiRows[0]?.totalUsers ?? 0);
        const active7d = Number(kpiRows[0]?.active7d ?? 0);
        const nearLimitCount = Number(kpiRows[0]?.nearLimitCount ?? 0);

        return {
          kpis: {
            totalUsers,
            d7RetentionPct:
              totalUsers > 0 ? Math.round((active7d / totalUsers) * 100) : 0,
            nearLimitCount,
          },
          defaultMonthlyAiQuota: systemConfig.defaultMonthlyAiQuota,
          users: rows.map((r) => ({
            id: r.id,
            displayName: r.displayName,
            email: null,
            planTier: "personal",
            accountStatus: "active",
            allowPersonalCalibration: true,
            aiCreditsUsed: Number(r.aiCreditsUsed),
            aiCreditsLimit: Number(r.aiCreditsLimit),
            mealCount: Number(r.mealCount),
            lastActiveAt: new Date(r.updatedAt).toISOString(),
            createdAt: new Date(r.createdAt).toISOString(),
          })),
          total: Number(countRows[0]?.count ?? 0),
          page: safePage,
          limit: safeLimit,
          tablesReady: false,
        };
      } catch {
        return {
          kpis: { totalUsers: 0, d7RetentionPct: 0, nearLimitCount: 0 },
          defaultMonthlyAiQuota: systemConfig.defaultMonthlyAiQuota,
          users: [],
          total: 0,
          page: safePage,
          limit: safeLimit,
          tablesReady: false,
        };
      }
    }
  },

  async updateUser(
    id: string,
    patch: {
      planTier?: AdminPlanTier;
      aiCreditsLimit?: number;
      allowPersonalCalibration?: boolean;
      accountStatus?: AdminAccountStatus;
    },
  ): Promise<AdminUserItemDto> {
    const sets: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (patch.planTier !== undefined) {
      sets.push(`"planTier" = $${idx}`);
      values.push(patch.planTier);
      idx += 1;
    }
    if (patch.aiCreditsLimit !== undefined) {
      sets.push(`"aiCreditsLimit" = $${idx}`);
      values.push(Math.round(patch.aiCreditsLimit));
      idx += 1;
    }
    if (patch.allowPersonalCalibration !== undefined) {
      sets.push(`"allowPersonalCalibration" = $${idx}`);
      values.push(patch.allowPersonalCalibration);
      idx += 1;
    }
    if (patch.accountStatus !== undefined) {
      sets.push(`"accountStatus" = $${idx}`);
      values.push(patch.accountStatus);
      idx += 1;
    }

    if (sets.length === 0) {
      throw new AppDomainError("Không có trường nào để cập nhật.", 400);
    }

    sets.push(`"updatedAt" = NOW()`);
    values.push(id);

    try {
      const updatedRows = await prisma.$queryRawUnsafe<RawUserRow[]>(
        `
        UPDATE "Profile" p
        SET ${sets.join(", ")}
        WHERE p.id = $${idx}
        RETURNING
          p.id,
          p."displayName",
          p."email",
          p."planTier",
          p."accountStatus",
          p."allowPersonalCalibration",
          p."aiCreditsUsed",
          p."aiCreditsLimit",
          (SELECT COUNT(*)::bigint FROM "MealLog" m WHERE m."profileId" = p.id) AS "mealCount",
          p."lastActiveAt",
          p."createdAt";
        `,
        ...values,
      );

      if (updatedRows.length === 0) {
        throw new AppDomainError("Không tìm thấy tài khoản người dùng.", 404, "NOT_FOUND");
      }

      const r = updatedRows[0];
      return {
        id: r.id,
        displayName: r.displayName,
        email: r.email,
        planTier: mapPlanTier(r.planTier),
        accountStatus: mapAccountStatus(r.accountStatus),
        allowPersonalCalibration: r.allowPersonalCalibration !== false,
        aiCreditsUsed: Number(r.aiCreditsUsed),
        aiCreditsLimit: Number(r.aiCreditsLimit),
        mealCount: Number(r.mealCount),
        lastActiveAt: r.lastActiveAt
          ? new Date(r.lastActiveAt).toISOString()
          : null,
        createdAt: new Date(r.createdAt).toISOString(),
      };
    } catch (error) {
      if (error instanceof AppDomainError) throw error;

      // Fallback nếu chỉ cập nhật aiCreditsLimit khi DB chưa push các cột mới
      const onlyLimit =
        patch.aiCreditsLimit !== undefined &&
        patch.planTier === undefined &&
        patch.allowPersonalCalibration === undefined &&
        patch.accountStatus === undefined;
      if (onlyLimit) {
        const updated = await prisma.profile.update({
          where: { id },
          data: { aiCreditsLimit: Math.round(patch.aiCreditsLimit!) },
          select: {
            id: true,
            displayName: true,
            aiCreditsUsed: true,
            aiCreditsLimit: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { meals: true } },
          },
        });
        return {
          id: updated.id,
          displayName: updated.displayName,
          email: null,
          planTier: "personal",
          accountStatus: "active",
          allowPersonalCalibration: true,
          aiCreditsUsed: updated.aiCreditsUsed,
          aiCreditsLimit: updated.aiCreditsLimit,
          mealCount: updated._count.meals,
          lastActiveAt: updated.updatedAt.toISOString(),
          createdAt: updated.createdAt.toISOString(),
        };
      }

      throw new AppDomainError(
        "Cơ sở dữ liệu chưa đồng bộ các cột gói cước/trạng thái. Hãy chạy `bunx prisma db push` sau khi dừng server.",
        503,
        "SCHEMA_NOT_READY",
      );
    }
  },

  async updateDefaultQuota(defaultMonthlyAiQuota: number): Promise<number> {
    const updated = await updateSystemConfig({ defaultMonthlyAiQuota });
    return updated.defaultMonthlyAiQuota;
  },
};
