import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().email("Informe um e-mail valido"),
  password: z.string().min(6, "A senha deve ter no minimo 6 caracteres"),
});

export const signUpSchema = signInSchema.extend({
  name: z.string().min(2, "Informe seu nome"),
});

export const resetSchema = z.object({
  email: z.string().email("Informe um e-mail valido"),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type ResetInput = z.infer<typeof resetSchema>;
