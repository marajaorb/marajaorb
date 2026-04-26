"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseEnv } from "@/lib/env";
import { ensureProfile } from "@/lib/data/service";
import { resetSchema, signInSchema, signUpSchema, type ResetInput, type SignInInput, type SignUpInput } from "@/lib/validations/auth";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";

export function AuthCard() {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [loading, setLoading] = useState(false);

  const signinForm = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const signupForm = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const resetForm = useForm<ResetInput>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      email: "",
    },
  });

  const disabled = useMemo(() => !hasSupabaseEnv(), []);

  const handleSignIn = signinForm.handleSubmit(async (values) => {
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword(values);

      if (error) throw error;

      toast.success("Login realizado com sucesso.");
      window.location.href = "/dashboard";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha no login.");
    } finally {
      setLoading(false);
    }
  });

  const handleSignUp = signupForm.handleSubmit(async (values) => {
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            name: values.name,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        await ensureProfile(supabase, {
          ...data.user,
          user_metadata: {
            ...data.user.user_metadata,
            name: values.name,
          },
        });
      }

      toast.success("Conta criada. Verifique seu e-mail para confirmar acesso.");
      setMode("signin");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha no cadastro.");
    } finally {
      setLoading(false);
    }
  });

  const handleReset = resetForm.handleSubmit(async (values) => {
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
      });

      if (error) throw error;

      toast.success("Enviamos um e-mail para recuperar sua conta.");
      setMode("signin");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao enviar e-mail de recuperacao.");
    } finally {
      setLoading(false);
    }
  });

  return (
    <Card className="mx-auto w-full max-w-lg border-white/40 bg-white/85 p-6 dark:border-slate-800 dark:bg-slate-950/85">
      <CardHeader className="mb-5 block space-y-2 px-0">
        <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
          <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
          Acesso Seguro com Supabase
        </span>
        <CardTitle className="text-2xl">Entre no Mapa de Processos</CardTitle>
        <CardDescription>
          Organize seus fluxos, tarefas e rotinas da loja em um unico lugar com sincronizacao entre celular e notebook.
        </CardDescription>
      </CardHeader>

      <Tabs
        className="mb-5 w-full"
        onValueChange={(value) => setMode(value as "signin" | "signup" | "reset")}
        options={[
          { value: "signin", label: "Login" },
          { value: "signup", label: "Cadastro" },
          { value: "reset", label: "Recuperar" },
        ]}
        value={mode}
      />

      {disabled ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          Configure primeiro `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` no arquivo `.env.local`.
        </div>
      ) : null}

      {mode === "signin" ? (
        <form className="space-y-3" onSubmit={handleSignIn}>
          <div>
            <label className="mb-1 block text-sm font-medium">E-mail</label>
            <Input {...signinForm.register("email")} placeholder="voce@empresa.com" type="email" />
            <p className="mt-1 text-xs text-rose-600">{signinForm.formState.errors.email?.message}</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Senha</label>
            <Input {...signinForm.register("password")} placeholder="******" type="password" />
            <p className="mt-1 text-xs text-rose-600">{signinForm.formState.errors.password?.message}</p>
          </div>
          <Button className="w-full" disabled={loading || disabled} type="submit">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Entrar
          </Button>
        </form>
      ) : null}

      {mode === "signup" ? (
        <form className="space-y-3" onSubmit={handleSignUp}>
          <div>
            <label className="mb-1 block text-sm font-medium">Nome</label>
            <Input {...signupForm.register("name")} placeholder="Seu nome" />
            <p className="mt-1 text-xs text-rose-600">{signupForm.formState.errors.name?.message}</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">E-mail</label>
            <Input {...signupForm.register("email")} placeholder="voce@empresa.com" type="email" />
            <p className="mt-1 text-xs text-rose-600">{signupForm.formState.errors.email?.message}</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Senha</label>
            <Input {...signupForm.register("password")} placeholder="******" type="password" />
            <p className="mt-1 text-xs text-rose-600">{signupForm.formState.errors.password?.message}</p>
          </div>
          <Button className="w-full" disabled={loading || disabled} type="submit">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Criar conta
          </Button>
        </form>
      ) : null}

      {mode === "reset" ? (
        <form className="space-y-3" onSubmit={handleReset}>
          <div>
            <label className="mb-1 block text-sm font-medium">E-mail</label>
            <Input {...resetForm.register("email")} placeholder="voce@empresa.com" type="email" />
            <p className="mt-1 text-xs text-rose-600">{resetForm.formState.errors.email?.message}</p>
          </div>
          <Button className="w-full" disabled={loading || disabled} type="submit">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MailCheck className="mr-2 h-4 w-4" />}
            Enviar recuperacao
          </Button>
        </form>
      ) : null}
    </Card>
  );
}
