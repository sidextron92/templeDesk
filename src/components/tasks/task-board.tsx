"use client";

import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  FolderPlus,
  GripVertical,
  ListFilter,
  Plus,
  Search,
  Settings2,
  UserRound,
  X,
} from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import {
  archiveProject,
  createProject,
  createTask,
  updateProject,
  updateTaskDetails,
  updateTaskStatus,
} from "@/app/(authenticated)/task-actions";
import { ProjectManagerSheet } from "@/components/tasks/project-manager-sheet";
import { TaskEditorSheet } from "@/components/tasks/task-editor-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  BoardOwner,
  BoardProject,
  BoardSpaceKind,
  BoardTask,
  BoardTaskStatus,
  TaskDetailsInput,
} from "@/lib/tasks/types";
import { filterBoardTasks, type DueDateFilter } from "@/lib/tasks/filters";
import { cn } from "@/lib/utils";

const lanes = [
  { id: "inbox", label: "Inbox", marker: "bg-zinc-400" },
  { id: "next", label: "Next", marker: "bg-cyan-500" },
  { id: "in_progress", label: "In Progress", marker: "bg-teal-500" },
  { id: "waiting", label: "Waiting", marker: "bg-amber-500" },
  { id: "done", label: "Done", marker: "bg-emerald-600" },
] as const;

type TaskStatus = BoardTaskStatus;

function TaskCard({
  task,
  onEdit,
  onStatusChange,
}: {
  task: BoardTask;
  onEdit: () => void;
  onStatusChange: (status: TaskStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { status: task.status },
    });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <article
      className={cn(
        "bg-card relative min-h-32 rounded-lg border p-3 shadow-xs transition-[box-shadow,opacity]",
        isDragging && "z-20 opacity-70 shadow-lg",
        task.status === "done" && "bg-muted/45",
      )}
      ref={setNodeRef}
      style={style}
    >
      <div className="mb-3 flex items-start gap-2">
        <button
          aria-label={`Move ${task.title}`}
          className="text-muted-foreground hover:text-foreground hidden size-6 shrink-0 cursor-grab items-center justify-center rounded-sm active:cursor-grabbing md:flex"
          type="button"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
        <button
          className={cn(
            "hover:text-primary min-w-0 flex-1 text-left text-sm leading-5 font-medium transition-colors",
            task.status === "done" && "text-muted-foreground line-through",
          )}
          onClick={onEdit}
          type="button"
        >
          {task.title}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Badge variant="outline">{task.project}</Badge>
        {task.priority === "high" || task.priority === "urgent" ? (
          <Badge
            variant={task.priority === "urgent" ? "destructive" : "secondary"}
          >
            {task.priority}
          </Badge>
        ) : null}
      </div>

      <div className="text-muted-foreground flex min-h-5 items-center gap-3 text-xs">
        {task.due ? (
          <span className="flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="size-3" />
            {task.due}
          </span>
        ) : null}
        {task.checklist ? (
          <span className="flex items-center gap-1 tabular-nums">
            <CheckCircle2 aria-hidden="true" className="size-3" />
            {task.checklist.complete}/{task.checklist.total}
          </span>
        ) : null}
      </div>

      <Select
        value={task.status}
        onValueChange={(value) => onStatusChange(value as TaskStatus)}
      >
        <SelectTrigger
          aria-label={`Status for ${task.title}`}
          className="mt-3 w-full md:hidden"
          size="sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {lanes.map((lane) => (
            <SelectItem key={lane.id} value={lane.id}>
              {lane.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </article>
  );
}

function BoardLane({
  lane,
  tasks,
  activeLane,
  onEdit,
  onStatusChange,
}: {
  lane: (typeof lanes)[number];
  tasks: BoardTask[];
  activeLane: TaskStatus;
  onEdit: (task: BoardTask) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: lane.id });

  return (
    <section
      aria-labelledby={`${lane.id}-heading`}
      className={cn(
        "w-full min-w-0 md:block",
        activeLane !== lane.id && "hidden",
      )}
    >
      <div className="mb-3 flex h-8 items-center gap-2 px-1">
        <span
          aria-hidden="true"
          className={cn("size-2 rounded-full", lane.marker)}
        />
        <h2 className="text-sm font-semibold" id={`${lane.id}-heading`}>
          {lane.label}
        </h2>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          {tasks.length}
        </span>
      </div>
      <div
        className={cn(
          "bg-muted/35 min-h-[420px] space-y-2 rounded-lg border border-transparent p-2 transition-colors",
          isOver && "border-primary bg-accent/50",
        )}
        ref={setNodeRef}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={() => onEdit(task)}
            onStatusChange={(status) => onStatusChange(task.id, status)}
          />
        ))}
        {tasks.length === 0 ? (
          <div className="text-muted-foreground grid h-24 place-items-center text-xs">
            No tasks
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function TaskBoard({
  initialProjectCatalog,
  initialProjects,
  initialTasks,
  owners,
  spaceKind,
}: {
  initialProjectCatalog: BoardProject[];
  initialProjects: BoardProject[];
  initialTasks: BoardTask[];
  owners: BoardOwner[];
  spaceKind: BoardSpaceKind;
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [projects, setProjects] = useState(initialProjects);
  const [projectCatalog, setProjectCatalog] = useState(initialProjectCatalog);
  const [capture, setCapture] = useState("");
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState<"all" | TaskStatus>("all");
  const [dueDate, setDueDate] = useState<DueDateFilter>("all");
  const [ownerId, setOwnerId] = useState("all");
  const [activeLane, setActiveLane] = useState<TaskStatus>("inbox");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<BoardTask | null>(null);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isManagingProjects, setIsManagingProjects] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const visibleTasks = useMemo(() => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    return filterBoardTasks(tasks, {
      dueDate,
      ownerId,
      priority,
      projectId: project,
      query,
      status,
      today,
    });
  }, [dueDate, ownerId, priority, project, query, status, tasks]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    project !== "all" ||
    priority !== "all" ||
    status !== "all" ||
    dueDate !== "all" ||
    ownerId !== "all";

  function clearFilters() {
    setQuery("");
    setProject("all");
    setPriority("all");
    setStatus("all");
    setDueDate("all");
    setOwnerId("all");
  }

  function moveTask(taskId: string, status: TaskStatus) {
    const previousStatus = tasks.find((task) => task.id === taskId)?.status;
    if (!previousStatus || previousStatus === status) return;

    setSaveError(null);
    setTasks((current) =>
      current.map((task) => (task.id === taskId ? { ...task, status } : task)),
    );

    startTransition(async () => {
      try {
        await updateTaskStatus({ taskId, status });
      } catch {
        setTasks((current) =>
          current.map((task) =>
            task.id === taskId && task.status === status
              ? { ...task, status: previousStatus }
              : task,
          ),
        );
        setSaveError("The task status could not be saved.");
      }
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const targetStatus = event.over?.id;
    if (
      typeof targetStatus !== "string" ||
      !lanes.some((lane) => lane.id === targetStatus)
    )
      return;
    moveTask(String(event.active.id), targetStatus as TaskStatus);
  }

  function handleCapture(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    if (!title) {
      setSaveError("Enter a task title before adding the task.");
      return;
    }

    const projectId = project === "all" ? null : project;
    const projectName =
      projects.find((item) => item.id === projectId)?.name ?? "No project";
    const temporaryId = crypto.randomUUID();
    const optimisticTask: BoardTask = {
      id: temporaryId,
      title,
      description: "",
      status: "inbox",
      spaceKind,
      ownerId: owners[0]?.id ?? "optimistic-owner",
      ownerName: owners[0]?.name ?? "You",
      projectId,
      project: projectName,
      priority: "normal",
      dueDate: null,
      tags: [],
      creationSource: "manual",
      isFocus: false,
    };

    setSaveError(null);
    setTasks((current) => [...current, optimisticTask]);
    setCapture("");
    setActiveLane("inbox");

    startTransition(async () => {
      try {
        const savedTask = await createTask({ title, projectId, spaceKind });
        setTasks((current) =>
          current.map((task) => (task.id === temporaryId ? savedTask : task)),
        );
      } catch {
        setTasks((current) =>
          current.filter((task) => task.id !== temporaryId),
        );
        setSaveError("The task could not be created.");
      }
    });
  }

  function handleProjectCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) return;

    setSaveError(null);
    startTransition(async () => {
      try {
        const savedProject = await createProject({ name, spaceKind });
        setProjects((current) => [...current, savedProject]);
        setProjectCatalog((current) => [...current, savedProject]);
        setProject(savedProject.id);
        setProjectName("");
        setIsCreatingProject(false);
      } catch {
        setSaveError("The project could not be created.");
      }
    });
  }

  async function saveTaskDetails(input: TaskDetailsInput) {
    const previousTask = tasks.find((task) => task.id === input.taskId);
    if (!previousTask) return false;

    const selectedProject = projectCatalog.find(
      (projectItem) => projectItem.id === input.projectId,
    );
    const optimisticTask: BoardTask = {
      ...previousTask,
      ...input,
      project: selectedProject?.name ?? "No project",
      due: input.dueDate ?? undefined,
    };

    setSaveError(null);
    setEditingTask(optimisticTask);
    setTasks((current) =>
      input.spaceKind === spaceKind
        ? current.map((task) =>
            task.id === input.taskId ? optimisticTask : task,
          )
        : current.filter((task) => task.id !== input.taskId),
    );

    try {
      const savedTask = await updateTaskDetails(input);
      if (savedTask.spaceKind === spaceKind) {
        setTasks((current) =>
          current.map((task) => (task.id === savedTask.id ? savedTask : task)),
        );
      }
      setEditingTask(savedTask);
      return true;
    } catch {
      setTasks((current) => {
        const withoutTask = current.filter((task) => task.id !== input.taskId);
        return previousTask.spaceKind === spaceKind
          ? [...withoutTask, previousTask]
          : withoutTask;
      });
      setEditingTask(previousTask);
      setSaveError("The task details could not be saved.");
      return false;
    }
  }

  async function saveProject(input: {
    projectId: string;
    name: string;
    spaceKind: BoardSpaceKind;
  }) {
    setSaveError(null);
    try {
      const result = await updateProject(input);
      setProjectCatalog((current) =>
        current.map((item) =>
          item.id === input.projectId ? result.project : item,
        ),
      );
      setProjects((current) =>
        input.spaceKind === spaceKind
          ? current.map((item) =>
              item.id === input.projectId ? result.project : item,
            )
          : current.filter((item) => item.id !== input.projectId),
      );
      setTasks((current) =>
        current
          .filter(
            (task) =>
              input.spaceKind === spaceKind ||
              !result.movedTaskIds.includes(task.id),
          )
          .map((task) =>
            task.projectId === input.projectId
              ? { ...task, project: result.project.name }
              : task,
          ),
      );
      if (input.spaceKind !== spaceKind && project === input.projectId) {
        setProject("all");
      }
      return true;
    } catch {
      setSaveError("The project could not be updated.");
      return false;
    }
  }

  async function removeProject(projectId: string) {
    setSaveError(null);
    try {
      const result = await archiveProject({ projectId });
      setProjects((current) => current.filter((item) => item.id !== projectId));
      setProjectCatalog((current) =>
        current.filter((item) => item.id !== projectId),
      );
      setTasks((current) =>
        current.map((task) =>
          result.taskIds.includes(task.id)
            ? { ...task, projectId: null, project: "No project" }
            : task,
        ),
      );
      if (project === projectId) setProject("all");
      return true;
    } catch {
      setSaveError("The project could not be archived.");
      return false;
    }
  }

  const spaceLabel = spaceKind === "work" ? "Work" : "Personal";

  return (
    <main className="min-h-screen min-w-0 px-4 py-5 sm:px-7 sm:py-7 xl:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-primary mb-1 flex items-center gap-2 text-xs font-semibold uppercase">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 rounded-full",
                spaceKind === "work" ? "bg-teal-500" : "bg-amber-500",
              )}
            />
            {spaceLabel} space
          </div>
          <h1 className="text-2xl font-semibold">Task board</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {tasks.filter((task) => task.status !== "done").length} open tasks
            across {projects.length} projects
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            aria-label="Manage projects"
            disabled={!projects.length}
            onClick={() => setIsManagingProjects(true)}
            title="Manage projects"
            type="button"
            variant="outline"
          >
            <Settings2 aria-hidden="true" />
            <span className="hidden sm:inline">Manage</span>
          </Button>
          <Button
            onClick={() => setIsCreatingProject((current) => !current)}
            type="button"
            variant="outline"
          >
            <FolderPlus aria-hidden="true" />
            New project
          </Button>
        </div>
      </header>

      {isCreatingProject ? (
        <form
          className="bg-muted/35 mb-4 flex gap-2 rounded-lg border p-2"
          onSubmit={handleProjectCreate}
        >
          <Input
            aria-label="Project name"
            autoFocus
            className="bg-background h-9"
            maxLength={100}
            onChange={(event) => setProjectName(event.target.value)}
            placeholder={`New ${spaceLabel.toLowerCase()} project`}
            value={projectName}
          />
          <Button disabled={isPending || !projectName.trim()} type="submit">
            Create
          </Button>
        </form>
      ) : null}

      <form
        className="bg-card mb-4 flex gap-2 rounded-lg border p-2"
        onSubmit={handleCapture}
      >
        <Input
          aria-label="Task title"
          className="h-9 border-0 shadow-none focus-visible:ring-0"
          id="quick-capture"
          name="title"
          onChange={(event) => setCapture(event.target.value)}
          placeholder="Capture a task..."
          value={capture}
        />
        <Button type="submit">
          <Plus aria-hidden="true" />
          <span className="hidden sm:inline">Add task</span>
        </Button>
      </form>

      {saveError ? (
        <p className="text-destructive mb-4 text-sm" role="alert">
          {saveError}
        </p>
      ) : null}

      <div className="mb-5 flex flex-wrap gap-2 border-b pb-4">
        <label className="relative min-w-52 flex-1 sm:max-w-sm">
          <span className="sr-only">Search tasks</span>
          <Search
            aria-hidden="true"
            className="text-muted-foreground absolute top-2 left-2.5 size-4"
          />
          <Input
            className="pl-8"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks"
            value={query}
          />
        </label>
        <Select value={project} onValueChange={setProject}>
          <SelectTrigger aria-label="Filter by project" className="min-w-36">
            <ListFilter aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((projectItem) => (
              <SelectItem key={projectItem.id} value={projectItem.id}>
                {projectItem.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger aria-label="Filter by priority" className="min-w-32">
            <CircleDot aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(value) => {
            const nextStatus = value as "all" | TaskStatus;
            setStatus(nextStatus);
            if (nextStatus !== "all") setActiveLane(nextStatus);
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="min-w-32">
            <ListFilter aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {lanes.map((lane) => (
              <SelectItem key={lane.id} value={lane.id}>
                {lane.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={dueDate}
          onValueChange={(value) => setDueDate(value as DueDateFilter)}
        >
          <SelectTrigger aria-label="Filter by due date" className="min-w-36">
            <CalendarDays aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any due date</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="today">Due today</SelectItem>
            <SelectItem value="upcoming">Upcoming</SelectItem>
            <SelectItem value="none">No due date</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ownerId} onValueChange={setOwnerId}>
          <SelectTrigger aria-label="Filter by owner" className="min-w-36">
            <UserRound aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {owners.map((owner) => (
              <SelectItem key={owner.id} value={owner.id}>
                {owner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters ? (
          <Button onClick={clearFilters} type="button" variant="ghost">
            <X aria-hidden="true" />
            Clear
          </Button>
        ) : null}
      </div>

      <div className="mb-4 md:hidden">
        <Select
          value={activeLane}
          onValueChange={(value) => setActiveLane(value as TaskStatus)}
        >
          <SelectTrigger aria-label="Visible task lane" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {lanes.map((lane) => (
              <SelectItem key={lane.id} value={lane.id}>
                {lane.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DndContext
        collisionDetection={closestCorners}
        id={`task-board-${spaceKind}`}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {lanes.map((lane) => (
            <BoardLane
              activeLane={activeLane}
              key={lane.id}
              lane={lane}
              onEdit={setEditingTask}
              onStatusChange={moveTask}
              tasks={visibleTasks.filter((task) => task.status === lane.id)}
            />
          ))}
        </div>
      </DndContext>

      {editingTask ? (
        <TaskEditorSheet
          focusCount={tasks.filter((task) => task.isFocus).length}
          key={editingTask.id}
          onOpenChange={(open) => {
            if (!open) setEditingTask(null);
          }}
          onSave={saveTaskDetails}
          open
          projects={projectCatalog}
          task={editingTask}
        />
      ) : null}

      <ProjectManagerSheet
        onArchive={removeProject}
        onOpenChange={setIsManagingProjects}
        onUpdate={saveProject}
        open={isManagingProjects}
        projects={projects}
      />
    </main>
  );
}
