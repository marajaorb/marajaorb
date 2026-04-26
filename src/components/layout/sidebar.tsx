"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Workflow } from "lucide-react";
import { navItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();

  const handleSignOut = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error("Nao foi possivel sair da conta.");
      return;
    }

    window.location.href = "/login";
  };

  return (
    <aside className="flex h-full w-72 flex-col border-r border-slate-200 bg-white/80 p-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/60">
      <Link className="mb-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-teal-600 to-cyan-600 p-3 text-white dark:border-slate-700" href="/dashboard">
        <span className="rounded-xl bg-white/20 p-2">
          <Workflow className="h-5 w-5" />
        </span>
        <span>
          <p className="text-xs uppercase tracking-wide text-white/80">Mapa de Processos</p>
          <p className="text-sm font-semibold">Organizacao Inteligente</p>
        </span>
      </Link>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                active
                  ? "bg-teal-100 text-teal-900 dark:bg-teal-900/30 dark:text-teal-200"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
              )}
              href={item.href}
              key={item.href}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
        <p className="text-xs text-slate-500 dark:text-slate-400">Conectado como</p>
        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{userName || "Usuario"}</p>
        <Button className="mt-3 w-full" onClick={handleSignOut} variant="secondary">
          <LogOut className="mr-2 h-4 w-4" />
          Sair
        </Button>
      </div>
    </aside>
  );
}
