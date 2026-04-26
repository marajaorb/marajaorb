import { Workflow } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";

export default function LoginPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_10%_0%,rgba(6,182,212,0.2),transparent_30%),radial-gradient(circle_at_90%_100%,rgba(15,118,110,0.25),transparent_35%),#f8fafc] p-4 dark:bg-[radial-gradient(circle_at_10%_0%,rgba(15,118,110,0.35),transparent_25%),radial-gradient(circle_at_100%_100%,rgba(8,47,73,0.5),transparent_35%),#020617]">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl flex-col items-center justify-center gap-8 lg:flex-row lg:items-stretch">
        <section className="hidden w-full max-w-xl rounded-3xl border border-white/30 bg-white/70 p-8 shadow-xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/55 lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold text-white">
              <Workflow className="h-4 w-4" />
              Mapa de Processos
            </div>
            <h1 className="text-4xl font-bold leading-tight text-slate-900 dark:text-white">
              Organize tudo em um painel visual moderno e responsivo
            </h1>
            <p className="mt-4 text-slate-600 dark:text-slate-300">
              Projetos, organogramas, checklists, rotina diaria e acompanhamento em tempo real com sincronizacao segura.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {["ERP", "Estoque", "Financeiro", "Assistencia"].map((item) => (
              <div
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                key={item}
              >
                {item}
              </div>
            ))}
          </div>
        </section>

        <div className="w-full max-w-lg">
          <AuthCard />
        </div>
      </div>
    </div>
  );
}
