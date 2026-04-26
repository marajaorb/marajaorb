import { Activity, Archive, FolderKanban, Gauge, SearchCheck, Settings2 } from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge },
  { href: "/projects", label: "Projetos", icon: FolderKanban },
  { href: "/daily", label: "Rotina do Dia", icon: Activity },
  { href: "/pendencias", label: "Pendencias", icon: SearchCheck },
  { href: "/backup", label: "Backup", icon: Archive },
  { href: "/settings", label: "Configuracoes", icon: Settings2 },
] as const;
