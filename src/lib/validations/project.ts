import { z } from "zod";

export const projectSchema = z.object({
  title: z.string().min(2, "Nome do projeto obrigatorio").max(120),
  description: z.string().max(300).optional().or(z.literal("")),
  icon: z.string().min(1).max(32),
  color: z.string().min(4).max(20),
  type: z.enum(["checklist", "rotina", "assistencia", "estoque", "vendas", "financeiro", "sistema", "custom"]),
  archived: z.boolean().default(false),
});

export type ProjectInput = z.input<typeof projectSchema>;
