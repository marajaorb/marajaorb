import { z } from "zod";

export const nodeSchema = z.object({
  title: z.string().min(2, "Titulo obrigatorio").max(160),
  description: z.string().max(300).optional().or(z.literal("")),
  notes: z.string().max(10000).optional().or(z.literal("")),
  status: z.enum(["pending", "in_progress", "done", "review", "blocked"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.string().optional().or(z.literal("")),
  completed: z.boolean().default(false),
  collapsed: z.boolean().default(false),
});

export const checkItemSchema = z.object({
  title: z.string().min(1, "Item obrigatorio").max(180),
});

export type NodeInput = z.input<typeof nodeSchema>;
export type CheckItemInput = z.infer<typeof checkItemSchema>;
