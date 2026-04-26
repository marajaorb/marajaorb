import type { SupabaseClient, User } from "@supabase/supabase-js";
import { DEFAULT_DAILY_COLUMNS } from "@/lib/constants";
import { calculateProjectProgress } from "@/lib/utils";
import type {
  BackupPayload,
  DailyBoard,
  DailyColumn,
  DailyTask,
  NodeCheckItem,
  NodeItem,
  Profile,
  Project,
  ProjectWithStats,
  TaskPriority,
  TaskStatus,
  UserSettings,
  ViewMode,
} from "@/types/domain";

type DatabaseClient = SupabaseClient;

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function ensureProfile(supabase: DatabaseClient, user: User) {
  const payload = {
    id: user.id,
    email: user.email ?? "",
    name: user.user_metadata?.name ?? user.email?.split("@")[0] ?? "Usuario",
  };

  const { error } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
  throwIfError(error);
}

export async function getProfile(supabase: DatabaseClient, userId: string) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  throwIfError(error);
  return data as Profile;
}

export async function getSettings(supabase: DatabaseClient, userId: string) {
  const { data, error } = await supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle();
  throwIfError(error);

  if (data) {
    return data as UserSettings;
  }

  const defaults = {
    user_id: userId,
    view_mode: "auto",
    theme_mode: "system",
    density_mode: "comfortable",
    accent_color: "#0f766e",
    confirm_before_delete: true,
  };

  const { data: created, error: createError } = await supabase
    .from("user_settings")
    .insert(defaults)
    .select("*")
    .single();

  throwIfError(createError);
  return created as UserSettings;
}

export async function updateSettings(
  supabase: DatabaseClient,
  userId: string,
  values: Partial<Pick<UserSettings, "view_mode" | "theme_mode" | "density_mode" | "accent_color" | "confirm_before_delete">>,
) {
  const { data, error } = await supabase
    .from("user_settings")
    .upsert(
      {
        user_id: userId,
        ...values,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  throwIfError(error);
  return data as UserSettings;
}

export async function fetchProjectsWithStats(supabase: DatabaseClient, userId: string, archived = false) {
  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .eq("archived", archived)
    .order("updated_at", { ascending: false });

  throwIfError(error);

  const projectRows = (projects ?? []) as Project[];
  if (!projectRows.length) return [] as ProjectWithStats[];

  const projectIds = projectRows.map((project) => project.id);

  const { data: nodes, error: nodesError } = await supabase
    .from("nodes")
    .select("id, project_id, completed, status, priority")
    .eq("user_id", userId)
    .in("project_id", projectIds);

  throwIfError(nodesError);

  const grouped = new Map<string, { total: number; completed: number; pending: number; urgent: number; review: number }>();

  (nodes ?? []).forEach((node) => {
    const item = grouped.get(node.project_id) ?? { total: 0, completed: 0, pending: 0, urgent: 0, review: 0 };
    item.total += 1;
    if (node.completed) item.completed += 1;
    if (node.status === "pending" || node.status === "in_progress" || node.status === "blocked") item.pending += 1;
    if (node.priority === "urgent") item.urgent += 1;
    if (node.status === "review") item.review += 1;
    grouped.set(node.project_id, item);
  });

  return projectRows.map((project) => {
    const stats = grouped.get(project.id) ?? { total: 0, completed: 0, pending: 0, urgent: 0, review: 0 };

    return {
      ...project,
      totalNodes: stats.total,
      completedNodes: stats.completed,
      progress: stats.total ? Math.round((stats.completed / stats.total) * 100) : 0,
      pendingCount: stats.pending,
      urgentCount: stats.urgent,
      reviewCount: stats.review,
    };
  });
}

export async function fetchDashboardStats(supabase: DatabaseClient, userId: string) {
  const projects = await fetchProjectsWithStats(supabase, userId, false);

  const pendingTasks = projects.reduce((sum, project) => sum + project.pendingCount, 0);
  const completedTasks = projects.reduce((sum, project) => sum + project.completedNodes, 0);
  const urgentItems = projects.reduce((sum, project) => sum + project.urgentCount, 0);
  const reviewItems = projects.reduce((sum, project) => sum + project.reviewCount, 0);

  return {
    projects,
    stats: {
      totalProjects: projects.length,
      pendingTasks,
      completedTasks,
      urgentItems,
      reviewItems,
    },
  };
}

export async function createProject(supabase: DatabaseClient, userId: string, input: Partial<Project>) {
  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      title: input.title ?? "Novo Projeto",
      description: input.description ?? "",
      icon: input.icon ?? "FolderKanban",
      color: input.color ?? "#0f766e",
      type: input.type ?? "custom",
      archived: false,
    })
    .select("*")
    .single();

  throwIfError(error);
  return data as Project;
}

export async function updateProject(supabase: DatabaseClient, projectId: string, userId: string, input: Partial<Project>) {
  const { data, error } = await supabase
    .from("projects")
    .update({
      title: input.title,
      description: input.description,
      icon: input.icon,
      color: input.color,
      type: input.type,
      archived: input.archived,
    })
    .eq("id", projectId)
    .eq("user_id", userId)
    .select("*")
    .single();

  throwIfError(error);
  return data as Project;
}

export async function deleteProject(supabase: DatabaseClient, projectId: string, userId: string) {
  const { error } = await supabase.from("projects").delete().eq("id", projectId).eq("user_id", userId);
  throwIfError(error);
}

export async function duplicateProject(supabase: DatabaseClient, projectId: string, userId: string) {
  const { data: sourceProject, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();

  throwIfError(error);

  const { data: sourceNodes, error: nodesError } = await supabase
    .from("nodes")
    .select("*")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .order("position", { ascending: true });

  throwIfError(nodesError);

  const sourceNodeIds = (sourceNodes ?? []).map((node) => node.id);
  const sourceCheckQuery = supabase.from("node_check_items").select("*").eq("user_id", userId);
  if (sourceNodeIds.length) {
    sourceCheckQuery.in("node_id", sourceNodeIds);
  }
  const { data: sourceChecks, error: checksError } = await sourceCheckQuery.order("position", { ascending: true });
  throwIfError(checksError);

  const { data: createdProject, error: createError } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      title: `${sourceProject.title} (Copia)`,
      description: sourceProject.description,
      icon: sourceProject.icon,
      color: sourceProject.color,
      type: sourceProject.type,
      archived: false,
    })
    .select("*")
    .single();

  throwIfError(createError);

  const oldToNewNodeId = new Map<string, string>();
  const pendingNodes = [...(sourceNodes ?? [])];
  const createdNodes: NodeItem[] = [];

  while (pendingNodes.length) {
    const batch = pendingNodes.filter((node) => !node.parent_id || oldToNewNodeId.has(node.parent_id));

    if (!batch.length) break;

    const payload = batch.map((node) => {
      const newId = crypto.randomUUID();
      oldToNewNodeId.set(node.id, newId);

      return {
        id: newId,
        user_id: userId,
        project_id: createdProject.id,
        parent_id: node.parent_id ? oldToNewNodeId.get(node.parent_id) ?? null : null,
        title: node.title,
        description: node.description,
        notes: node.notes,
        status: node.status,
        priority: node.priority,
        due_date: node.due_date,
        completed: node.completed,
        collapsed: node.collapsed,
        position: node.position,
        layout_x: node.layout_x,
        layout_y: node.layout_y,
      };
    });

    const { data: inserted, error: insertError } = await supabase.from("nodes").insert(payload).select("*");
    throwIfError(insertError);
    createdNodes.push(...((inserted ?? []) as NodeItem[]));

    batch.forEach((node) => {
      const index = pendingNodes.findIndex((item) => item.id === node.id);
      if (index !== -1) pendingNodes.splice(index, 1);
    });
  }

  const sourceCheckRows = (sourceChecks ?? []).filter((item) => oldToNewNodeId.has(item.node_id));
  if (sourceCheckRows.length) {
    const payload = sourceCheckRows.map((item) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      node_id: oldToNewNodeId.get(item.node_id) ?? "",
      title: item.title,
      completed: item.completed,
      position: item.position,
    }));

    const { error: insertChecksError } = await supabase.from("node_check_items").insert(payload);
    throwIfError(insertChecksError);
  }

  return {
    project: createdProject as Project,
    nodes: createdNodes,
  };
}

export async function fetchProjectDetail(supabase: DatabaseClient, userId: string, projectId: string) {
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();

  throwIfError(projectError);

  const { data: nodes, error: nodesError } = await supabase
    .from("nodes")
    .select("*")
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .order("position", { ascending: true });

  throwIfError(nodesError);

  const nodeRows = (nodes ?? []) as NodeItem[];
  const nodeIds = nodeRows.map((node) => node.id);

  if (!nodeIds.length) {
    return {
      project: project as Project,
      nodes: nodeRows,
      checkItems: [] as NodeCheckItem[],
    };
  }

  const { data: checkItems, error: checksError } = await supabase
    .from("node_check_items")
    .select("*")
    .eq("user_id", userId)
    .in("node_id", nodeIds)
    .order("position", { ascending: true });

  throwIfError(checksError);

  return {
    project: project as Project,
    nodes: nodeRows,
    checkItems: (checkItems ?? []) as NodeCheckItem[],
  };
}

export async function createNode(
  supabase: DatabaseClient,
  userId: string,
  projectId: string,
  input: Partial<NodeItem> & { parent_id?: string | null; title: string },
) {
  const { data: latest, error: latestError } = await supabase
    .from("nodes")
    .select("position")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .eq("parent_id", input.parent_id ?? null)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  throwIfError(latestError);

  const { data, error } = await supabase
    .from("nodes")
    .insert({
      user_id: userId,
      project_id: projectId,
      parent_id: input.parent_id ?? null,
      title: input.title,
      description: input.description ?? "",
      notes: input.notes ?? "",
      status: input.status ?? "pending",
      priority: input.priority ?? "medium",
      due_date: input.due_date ?? null,
      completed: input.completed ?? false,
      collapsed: input.collapsed ?? false,
      position: (latest?.position ?? -1) + 1,
      layout_x: input.layout_x ?? null,
      layout_y: input.layout_y ?? null,
    })
    .select("*")
    .single();

  throwIfError(error);
  return data as NodeItem;
}

export async function updateNode(supabase: DatabaseClient, userId: string, nodeId: string, input: Partial<NodeItem>) {
  const { data, error } = await supabase
    .from("nodes")
    .update({
      title: input.title,
      description: input.description,
      notes: input.notes,
      status: input.status,
      priority: input.priority,
      due_date: input.due_date,
      completed: input.completed,
      collapsed: input.collapsed,
      parent_id: input.parent_id,
      position: input.position,
      layout_x: input.layout_x,
      layout_y: input.layout_y,
    })
    .eq("id", nodeId)
    .eq("user_id", userId)
    .select("*")
    .single();

  throwIfError(error);
  return data as NodeItem;
}

export async function deleteNode(supabase: DatabaseClient, userId: string, nodeId: string) {
  const { error } = await supabase.from("nodes").delete().eq("id", nodeId).eq("user_id", userId);
  throwIfError(error);
}

export async function createCheckItem(supabase: DatabaseClient, userId: string, nodeId: string, title: string) {
  const { data: latest, error: latestError } = await supabase
    .from("node_check_items")
    .select("position")
    .eq("node_id", nodeId)
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  throwIfError(latestError);

  const { data, error } = await supabase
    .from("node_check_items")
    .insert({
      user_id: userId,
      node_id: nodeId,
      title,
      completed: false,
      position: (latest?.position ?? -1) + 1,
    })
    .select("*")
    .single();

  throwIfError(error);
  return data as NodeCheckItem;
}

export async function updateCheckItem(
  supabase: DatabaseClient,
  userId: string,
  checkItemId: string,
  input: Partial<NodeCheckItem>,
) {
  const { data, error } = await supabase
    .from("node_check_items")
    .update({
      title: input.title,
      completed: input.completed,
      position: input.position,
    })
    .eq("id", checkItemId)
    .eq("user_id", userId)
    .select("*")
    .single();

  throwIfError(error);
  return data as NodeCheckItem;
}

export async function deleteCheckItem(supabase: DatabaseClient, userId: string, checkItemId: string) {
  const { error } = await supabase.from("node_check_items").delete().eq("id", checkItemId).eq("user_id", userId);
  throwIfError(error);
}

export async function reorderCheckItems(supabase: DatabaseClient, userId: string, orderedIds: string[]) {
  const updates = orderedIds.map((id, index) =>
    supabase.from("node_check_items").update({ position: index }).eq("id", id).eq("user_id", userId),
  );

  await Promise.all(updates);
}

export async function reorderNodes(supabase: DatabaseClient, userId: string, orderedIds: string[]) {
  const updates = orderedIds.map((id, index) =>
    supabase.from("nodes").update({ position: index }).eq("id", id).eq("user_id", userId),
  );

  await Promise.all(updates);
}

export async function ensureDailyBoard(supabase: DatabaseClient, userId: string, date: string) {
  const { data: board, error } = await supabase
    .from("daily_boards")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  throwIfError(error);

  if (board) {
    return board as DailyBoard;
  }

  const { data: createdBoard, error: createError } = await supabase
    .from("daily_boards")
    .insert({
      user_id: userId,
      date,
      title: `Rotina ${date}`,
    })
    .select("*")
    .single();

  throwIfError(createError);

  const columnsPayload = DEFAULT_DAILY_COLUMNS.map((column, index) => ({
    user_id: userId,
    board_id: createdBoard.id,
    title: column.title,
    icon: column.icon,
    color: column.color,
    position: index,
  }));

  const { error: columnsError } = await supabase.from("daily_columns").insert(columnsPayload);
  throwIfError(columnsError);

  return createdBoard as DailyBoard;
}

export async function fetchDailyBoardData(supabase: DatabaseClient, userId: string, date: string) {
  const board = await ensureDailyBoard(supabase, userId, date);

  const { data: columns, error: columnsError } = await supabase
    .from("daily_columns")
    .select("*")
    .eq("board_id", board.id)
    .eq("user_id", userId)
    .order("position", { ascending: true });

  throwIfError(columnsError);

  const columnRows = (columns ?? []) as DailyColumn[];
  const columnIds = columnRows.map((column) => column.id);

  if (!columnIds.length) {
    return {
      board,
      columns: [] as DailyColumn[],
      tasks: [] as DailyTask[],
    };
  }

  const { data: tasks, error: tasksError } = await supabase
    .from("daily_tasks")
    .select("*")
    .eq("user_id", userId)
    .in("column_id", columnIds)
    .order("position", { ascending: true });

  throwIfError(tasksError);

  return {
    board,
    columns: columnRows,
    tasks: (tasks ?? []) as DailyTask[],
  };
}

export async function createDailyColumn(supabase: DatabaseClient, userId: string, boardId: string, title: string) {
  const { data: latest, error: latestError } = await supabase
    .from("daily_columns")
    .select("position")
    .eq("board_id", boardId)
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  throwIfError(latestError);

  const { data, error } = await supabase
    .from("daily_columns")
    .insert({
      user_id: userId,
      board_id: boardId,
      title,
      icon: "ListTodo",
      color: "#0f766e",
      position: (latest?.position ?? -1) + 1,
    })
    .select("*")
    .single();

  throwIfError(error);
  return data as DailyColumn;
}

export async function updateDailyColumn(
  supabase: DatabaseClient,
  userId: string,
  columnId: string,
  input: Partial<DailyColumn>,
) {
  const { data, error } = await supabase
    .from("daily_columns")
    .update({
      title: input.title,
      icon: input.icon,
      color: input.color,
      position: input.position,
    })
    .eq("id", columnId)
    .eq("user_id", userId)
    .select("*")
    .single();

  throwIfError(error);
  return data as DailyColumn;
}

export async function deleteDailyColumn(supabase: DatabaseClient, userId: string, columnId: string) {
  const { error } = await supabase.from("daily_columns").delete().eq("id", columnId).eq("user_id", userId);
  throwIfError(error);
}

export async function createDailyTask(
  supabase: DatabaseClient,
  userId: string,
  columnId: string,
  input: Partial<DailyTask> & { title: string },
) {
  const { data: latest, error: latestError } = await supabase
    .from("daily_tasks")
    .select("position")
    .eq("column_id", columnId)
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  throwIfError(latestError);

  const { data, error } = await supabase
    .from("daily_tasks")
    .insert({
      user_id: userId,
      column_id: columnId,
      title: input.title,
      notes: input.notes ?? "",
      completed: input.completed ?? false,
      status: input.status ?? "pending",
      priority: input.priority ?? "medium",
      scheduled_time: input.scheduled_time ?? null,
      position: (latest?.position ?? -1) + 1,
    })
    .select("*")
    .single();

  throwIfError(error);
  return data as DailyTask;
}

export async function updateDailyTask(supabase: DatabaseClient, userId: string, taskId: string, input: Partial<DailyTask>) {
  const { data, error } = await supabase
    .from("daily_tasks")
    .update({
      title: input.title,
      notes: input.notes,
      completed: input.completed,
      status: input.status,
      priority: input.priority,
      scheduled_time: input.scheduled_time,
      column_id: input.column_id,
      position: input.position,
    })
    .eq("id", taskId)
    .eq("user_id", userId)
    .select("*")
    .single();

  throwIfError(error);
  return data as DailyTask;
}

export async function deleteDailyTask(supabase: DatabaseClient, userId: string, taskId: string) {
  const { error } = await supabase.from("daily_tasks").delete().eq("id", taskId).eq("user_id", userId);
  throwIfError(error);
}

export async function reorderDailyColumns(supabase: DatabaseClient, userId: string, orderedIds: string[]) {
  await Promise.all(
    orderedIds.map((id, index) => supabase.from("daily_columns").update({ position: index }).eq("id", id).eq("user_id", userId)),
  );
}

export async function reorderDailyTasks(
  supabase: DatabaseClient,
  userId: string,
  updates: { id: string; column_id: string; position: number }[],
) {
  await Promise.all(
    updates.map((task) =>
      supabase
        .from("daily_tasks")
        .update({ column_id: task.column_id, position: task.position })
        .eq("id", task.id)
        .eq("user_id", userId),
    ),
  );
}

export async function copyDailyFromPrevious(supabase: DatabaseClient, userId: string, date: string) {
  const targetBoard = await ensureDailyBoard(supabase, userId, date);

  const { data: previousBoard, error: previousBoardError } = await supabase
    .from("daily_boards")
    .select("*")
    .eq("user_id", userId)
    .lt("date", date)
    .order("date", { ascending: false })
    .limit(1)
    .maybeSingle();

  throwIfError(previousBoardError);

  if (!previousBoard) {
    return { copied: false };
  }

  const { data: currentColumns, error: currentColumnsError } = await supabase
    .from("daily_columns")
    .select("id")
    .eq("board_id", targetBoard.id)
    .eq("user_id", userId);

  throwIfError(currentColumnsError);

  const currentIds = (currentColumns ?? []).map((column) => column.id);
  if (currentIds.length) {
    const { error: deleteTasksError } = await supabase.from("daily_tasks").delete().in("column_id", currentIds).eq("user_id", userId);
    throwIfError(deleteTasksError);

    const { error: deleteColumnsError } = await supabase.from("daily_columns").delete().in("id", currentIds).eq("user_id", userId);
    throwIfError(deleteColumnsError);
  }

  const { data: sourceColumns, error: sourceColumnsError } = await supabase
    .from("daily_columns")
    .select("*")
    .eq("board_id", previousBoard.id)
    .eq("user_id", userId)
    .order("position", { ascending: true });

  throwIfError(sourceColumnsError);

  const sourceColumnRows = (sourceColumns ?? []) as DailyColumn[];

  if (!sourceColumnRows.length) {
    return { copied: false };
  }

  const oldToNewColumn = new Map<string, string>();
  const columnsPayload = sourceColumnRows.map((column, index) => {
    const newId = crypto.randomUUID();
    oldToNewColumn.set(column.id, newId);

    return {
      id: newId,
      user_id: userId,
      board_id: targetBoard.id,
      title: column.title,
      icon: column.icon,
      color: column.color,
      position: index,
    };
  });

  const { error: insertColumnsError } = await supabase.from("daily_columns").insert(columnsPayload);
  throwIfError(insertColumnsError);

  const sourceColumnIds = sourceColumnRows.map((column) => column.id);
  const { data: sourceTasks, error: sourceTasksError } = await supabase
    .from("daily_tasks")
    .select("*")
    .eq("user_id", userId)
    .in("column_id", sourceColumnIds)
    .order("position", { ascending: true });

  throwIfError(sourceTasksError);

  if ((sourceTasks ?? []).length) {
    const tasksPayload = (sourceTasks ?? []).map((task) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      column_id: oldToNewColumn.get(task.column_id) ?? "",
      title: task.title,
      notes: task.notes,
      completed: false,
      status: "pending" as TaskStatus,
      priority: task.priority as TaskPriority,
      scheduled_time: task.scheduled_time,
      position: task.position,
    }));

    const { error: insertTasksError } = await supabase.from("daily_tasks").insert(tasksPayload);
    throwIfError(insertTasksError);
  }

  return { copied: true };
}

export async function globalSearch(
  supabase: DatabaseClient,
  userId: string,
  query: string,
  filters?: {
    status?: TaskStatus | "all";
    priority?: TaskPriority | "all";
    completed?: "all" | "yes" | "no";
    projectId?: string | "all";
  },
) {
  const term = `%${query.trim()}%`;

  const projectQuery = supabase
    .from("projects")
    .select("id, title, description, updated_at")
    .eq("user_id", userId)
    .or(`title.ilike.${term},description.ilike.${term}`)
    .limit(25);

  const nodeQuery = supabase
    .from("nodes")
    .select("id, project_id, title, description, notes, status, priority, completed, due_date, updated_at")
    .eq("user_id", userId)
    .or(`title.ilike.${term},description.ilike.${term},notes.ilike.${term}`)
    .limit(60);

  const taskQuery = supabase
    .from("daily_tasks")
    .select("id, title, notes, status, priority, completed, updated_at")
    .eq("user_id", userId)
    .or(`title.ilike.${term},notes.ilike.${term}`)
    .limit(60);

  const checkQuery = supabase
    .from("node_check_items")
    .select("id, title, completed, updated_at, node_id")
    .eq("user_id", userId)
    .ilike("title", term)
    .limit(40);

  if (filters?.status && filters.status !== "all") {
    nodeQuery.eq("status", filters.status);
    taskQuery.eq("status", filters.status);
  }

  if (filters?.priority && filters.priority !== "all") {
    nodeQuery.eq("priority", filters.priority);
    taskQuery.eq("priority", filters.priority);
  }

  if (filters?.completed === "yes") {
    nodeQuery.eq("completed", true);
    taskQuery.eq("completed", true);
    checkQuery.eq("completed", true);
  }

  if (filters?.completed === "no") {
    nodeQuery.eq("completed", false);
    taskQuery.eq("completed", false);
    checkQuery.eq("completed", false);
  }

  if (filters?.projectId && filters.projectId !== "all") {
    nodeQuery.eq("project_id", filters.projectId);
  }

  const [{ data: projects, error: projectsError }, { data: nodes, error: nodesError }, { data: tasks, error: tasksError }, { data: checks, error: checksError }] =
    await Promise.all([projectQuery, nodeQuery, taskQuery, checkQuery]);

  throwIfError(projectsError);
  throwIfError(nodesError);
  throwIfError(tasksError);
  throwIfError(checksError);

  return {
    projects: projects ?? [],
    nodes: nodes ?? [],
    tasks: tasks ?? [],
    checks: checks ?? [],
  };
}

export async function fetchPendingPanel(supabase: DatabaseClient, userId: string) {
  const { data: nodes, error: nodeError } = await supabase
    .from("nodes")
    .select("id, project_id, title, status, priority, completed, due_date, updated_at")
    .eq("user_id", userId)
    .or("status.eq.pending,status.eq.in_progress,status.eq.review,status.eq.blocked,priority.eq.urgent")
    .order("updated_at", { ascending: false })
    .limit(300);

  throwIfError(nodeError);

  const { data: tasks, error: taskError } = await supabase
    .from("daily_tasks")
    .select("id, title, status, priority, completed, updated_at, scheduled_time")
    .eq("user_id", userId)
    .or("status.eq.pending,status.eq.in_progress,status.eq.review,status.eq.blocked,priority.eq.urgent")
    .order("updated_at", { ascending: false })
    .limit(300);

  throwIfError(taskError);

  return {
    nodes: nodes ?? [],
    tasks: tasks ?? [],
  };
}

export async function exportUserBackup(supabase: DatabaseClient, userId: string) {
  const [{ data: profile }, { data: settings }, { data: projects }, { data: nodes }, { data: checkItems }, { data: boards }, { data: columns }, { data: tasks }, { data: attachments }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("projects").select("*").eq("user_id", userId),
      supabase.from("nodes").select("*").eq("user_id", userId),
      supabase.from("node_check_items").select("*").eq("user_id", userId),
      supabase.from("daily_boards").select("*").eq("user_id", userId),
      supabase.from("daily_columns").select("*").eq("user_id", userId),
      supabase.from("daily_tasks").select("*").eq("user_id", userId),
      supabase.from("attachments").select("*").eq("user_id", userId),
    ]);

  const payload: BackupPayload = {
    exported_at: new Date().toISOString(),
    version: "1.0.0",
    profile: (profile ?? null) as Profile | null,
    settings: (settings ?? null) as UserSettings | null,
    projects: (projects ?? []) as Project[],
    nodes: (nodes ?? []) as NodeItem[],
    node_check_items: (checkItems ?? []) as NodeCheckItem[],
    daily_boards: (boards ?? []) as DailyBoard[],
    daily_columns: (columns ?? []) as DailyColumn[],
    daily_tasks: (tasks ?? []) as DailyTask[],
    attachments: (attachments ?? []) as any[],
  };

  return payload;
}

export async function importUserBackup(
  supabase: DatabaseClient,
  userId: string,
  payload: BackupPayload,
  options?: { overwrite?: boolean },
) {
  const overwrite = options?.overwrite ?? false;

  if (overwrite) {
    const { error: deleteTasksError } = await supabase.from("daily_tasks").delete().eq("user_id", userId);
    throwIfError(deleteTasksError);

    const { error: deleteColumnsError } = await supabase.from("daily_columns").delete().eq("user_id", userId);
    throwIfError(deleteColumnsError);

    const { error: deleteBoardsError } = await supabase.from("daily_boards").delete().eq("user_id", userId);
    throwIfError(deleteBoardsError);

    const { error: deleteChecksError } = await supabase.from("node_check_items").delete().eq("user_id", userId);
    throwIfError(deleteChecksError);

    const { error: deleteNodesError } = await supabase.from("nodes").delete().eq("user_id", userId);
    throwIfError(deleteNodesError);

    const { error: deleteProjectsError } = await supabase.from("projects").delete().eq("user_id", userId);
    throwIfError(deleteProjectsError);

    const { error: deleteAttachmentsError } = await supabase.from("attachments").delete().eq("user_id", userId);
    throwIfError(deleteAttachmentsError);
  }

  if (payload.projects.length) {
    const projects = payload.projects.map((project) => ({
      ...project,
      user_id: userId,
    }));

    const { error } = await supabase.from("projects").upsert(projects, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.nodes.length) {
    const nodes = payload.nodes.map((node) => ({
      ...node,
      user_id: userId,
    }));

    const { error } = await supabase.from("nodes").upsert(nodes, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.node_check_items.length) {
    const checkItems = payload.node_check_items.map((item) => ({
      ...item,
      user_id: userId,
    }));

    const { error } = await supabase.from("node_check_items").upsert(checkItems, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.daily_boards.length) {
    const boards = payload.daily_boards.map((board) => ({
      ...board,
      user_id: userId,
    }));

    const { error } = await supabase.from("daily_boards").upsert(boards, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.daily_columns.length) {
    const columns = payload.daily_columns.map((column) => ({
      ...column,
      user_id: userId,
    }));

    const { error } = await supabase.from("daily_columns").upsert(columns, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.daily_tasks.length) {
    const tasks = payload.daily_tasks.map((task) => ({
      ...task,
      user_id: userId,
    }));

    const { error } = await supabase.from("daily_tasks").upsert(tasks, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.attachments.length) {
    const attachments = payload.attachments.map((item) => ({
      ...item,
      user_id: userId,
    }));

    const { error } = await supabase.from("attachments").upsert(attachments, { onConflict: "id" });
    throwIfError(error);
  }

  if (payload.settings) {
    await updateSettings(supabase, userId, {
      view_mode: payload.settings.view_mode as ViewMode,
      theme_mode: payload.settings.theme_mode,
      density_mode: payload.settings.density_mode,
      accent_color: payload.settings.accent_color,
      confirm_before_delete: payload.settings.confirm_before_delete,
    });
  }

  if (payload.profile) {
    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      email: payload.profile.email,
      name: payload.profile.name,
    });
    throwIfError(error);
  }
}

export function computeProgressFromNodes(nodes: NodeItem[]) {
  return calculateProjectProgress(nodes);
}
