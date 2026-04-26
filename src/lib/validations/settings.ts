import { z } from "zod";

export const settingsSchema = z.object({
  view_mode: z.enum(["auto", "mobile", "desktop"]),
  theme_mode: z.enum(["light", "dark", "system"]),
  density_mode: z.enum(["comfortable", "compact"]),
  accent_color: z.string().min(4).max(20),
  confirm_before_delete: z.boolean(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
