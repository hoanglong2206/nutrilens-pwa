import type { WeightLog } from "@prisma/client";
import { prisma } from "../db/prisma";

export interface WeightLogResponseDto {
  id: string;
  dateIso: string;
  weightKg: number;
}

export function mapWeightToDto(entry: WeightLog): WeightLogResponseDto {
  return {
    id: entry.id,
    dateIso: entry.dateIso,
    weightKg: entry.weightKg,
  };
}

export const weightRepository = {
  async listByProfile(profileId: string): Promise<WeightLog[]> {
    return prisma.weightLog.findMany({
      where: { profileId },
      orderBy: { dateIso: "desc" },
    });
  },

  async upsert(
    profileId: string,
    dateIso: string,
    weightKg: number,
  ): Promise<WeightLog> {
    return prisma.weightLog.upsert({
      where: {
        profileId_dateIso: {
          profileId,
          dateIso,
        },
      },
      update: { weightKg },
      create: {
        profileId,
        dateIso,
        weightKg,
      },
    });
  },
};
