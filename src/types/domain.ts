export type TaskStatus = "pending" | "in_progress" | "done" | "review" | "blocked";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type ProjectType = "checklist" | "rotina" | "assistencia" | "estoque" | "vendas" | "financeiro" | "sistema" | "custom";

export type ViewMode = "auto" | "mobile" | "desktop";

export type ThemeMode = "light" | "dark" | "system";

export type DensityMode = "comfortable" | "compact";

export type NodeViewMode = "tree" | "org" | "list";

export interface BaseEntity {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings extends BaseEntity {
  view_mode: ViewMode;
  theme_mode: ThemeMode;
  density_mode: DensityMode;
  accent_color: string;
  confirm_before_delete: boolean;
}

export interface Project extends BaseEntity {
  title: string;
  description: string | null;
  icon: string;
  color: string;
  type: ProjectType;
  archived: boolean;
}

export interface NodeItem extends BaseEntity {
  project_id: string;
  parent_id: string | null;
  title: string;
  description: string | null;
  notes: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  completed: boolean;
  collapsed: boolean;
  position: number;
  layout_x: number | null;
  layout_y: number | null;
}

export interface NodeCheckItem extends BaseEntity {
  node_id: string;
  title: string;
  completed: boolean;
  position: number;
}

export interface DailyBoard extends BaseEntity {
  date: string;
  title: string;
}

export interface DailyColumn extends BaseEntity {
  board_id: string;
  title: string;
  icon: string;
  color: string;
  position: number;
}

export interface DailyTask extends BaseEntity {
  column_id: string;
  title: string;
  notes: string | null;
  completed: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  scheduled_time: string | null;
  position: number;
}

export interface Attachment extends BaseEntity {
  related_type: "project" | "node" | "daily_task";
  related_id: string;
  url: string;
  file_name: string;
  file_type: string;
}

export interface NodeWithMeta extends NodeItem {
  children: NodeWithMeta[];
  checkItems: NodeCheckItem[];
  depth: number;
  childCount: number;
  completedChildren: number;
  progress: number;
}

export interface ProjectWithStats extends Project {
  totalNodes: number;
  completedNodes: number;
  progress: number;
  pendingCount: number;
  urgentCount: number;
  reviewCount: number;
}

export interface DashboardStats {
  totalProjects: number;
  pendingTasks: number;
  completedTasks: number;
  urgentItems: number;
  reviewItems: number;
}

export interface GlobalSearchResult {
  type: "project" | "node" | "check_item" | "daily_task";
  id: string;
  project_id?: string;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  updated_at: string;
}

export interface BackupPayload {
  exported_at: string;
  version: string;
  profile: Profile | null;
  settings: UserSettings | null;
  projects: Project[];
  nodes: NodeItem[];
  node_check_items: NodeCheckItem[];
  daily_boards: DailyBoard[];
  daily_columns: DailyColumn[];
  daily_tasks: DailyTask[];
  attachments: Attachment[];
}
