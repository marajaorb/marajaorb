import { z } from "zod";

export const dailyBoardSchema = z.object({
  date: z.string().min(10),
  title: z.string().min(2).max(120),
});

export const dailyColumnSchema = z.object({
  title: z.string().min(1).max(80),
  icon: z.string().min(1).max(40),
  color: z.string().min(4).max(20),
});

export const dailyTaskSchema = z.object({
  title: z.string().min(1, "Titulo obrigatorio").max(180),
  notes: z.string().max(3000).optional().or(z.literal("")),
  completed: z.boolean().default(false),
  status: z.enum(["pending", "in_progress", "done", "review", "blocked"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  scheduled_time: z.string().optional().or(z.literal("")),
});

export type DailyBoardInput = z.infer<typeof dailyBoardSchema>;
export type DailyColumnInput = z.infer<typeof dailyColumnSchema>;
export type DailyTaskInput = z.infer<typeof dailyTaskSchema>;
