import { TaskPriority, TaskStatus, ViewMode } from "@/types/domain";

export const STATUS_OPTIONS: { label: string; value: TaskStatus }[] = [
  { label: "Pendente", value: "pending" },
  { label: "Em andamento", value: "in_progress" },
  { label: "Concluido", value: "done" },
  { label: "Revisar", value: "review" },
  { label: "Bloqueado", value: "blocked" },
];

export const PRIORITY_OPTIONS: { label: string; value: TaskPriority }[] = [
  { label: "Baixa", value: "low" },
  { label: "Media", value: "medium" },
  { label: "Alta", value: "high" },
  { label: "Urgente", value: "urgent" },
];

export const VIEW_MODE_OPTIONS: { label: string; value: ViewMode }[] = [
  { label: "Automatico", value: "auto" },
  { label: "Celular", value: "mobile" },
  { label: "Notebook", value: "desktop" },
];

export const DEFAULT_DAILY_COLUMNS = [
  { title: "Loja", icon: "Store", color: "#0f766e" },
  { title: "Assistencia", icon: "Wrench", color: "#1d4ed8" },
  { title: "Estoque", icon: "Boxes", color: "#b45309" },
  { title: "ERP", icon: "Database", color: "#0369a1" },
  { title: "Financeiro", icon: "Wallet", color: "#166534" },
  { title: "Compras", icon: "ShoppingCart", color: "#be185d" },
  { title: "Atendimento", icon: "Headset", color: "#7c3aed" },
] as const;

export const APP_NAME = "Mapa de Processos";
