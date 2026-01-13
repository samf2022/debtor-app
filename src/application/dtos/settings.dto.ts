import { z } from "zod";

export const updateSettingsSchema = z.object({
  bcvRate: z.number().positive("La tasa debe ser mayor a 0"),
});

export type UpdateSettingsDTO = z.infer<typeof updateSettingsSchema>;

export interface SettingsDTO {
  bcvRate: number;
  updatedAt: string;
}
