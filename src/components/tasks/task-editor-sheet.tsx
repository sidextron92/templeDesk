"use client";

import {
  CheckCircle2,
  Circle,
  Plus,
  Repeat2,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  addChecklistItem,
  deleteChecklistItem,
  getTaskExtras,
  saveRecurrenceRule,
  toggleChecklistItem,
} from "@/app/(authenticated)/task-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type {
  BoardProject,
  BoardSpaceKind,
  BoardTask,
  BoardTaskPriority,
  BoardTaskStatus,
  TaskDetailsInput,
} from "@/lib/tasks/types";
import type { RecurrenceFrequency } from "@/lib/tasks/recurrence";
import { cn } from "@/lib/utils";

const statusOptions: { label: string; value: BoardTaskStatus }[] = [
  { label: "Inbox", value: "inbox" },
  { label: "Next", value: "next" },
  { label: "In Progress", value: "in_progress" },
  { label: "Waiting", value: "waiting" },
  { label: "Done", value: "done" },
];
const priorityOptions: { label: string; value: BoardTaskPriority }[] = [
  { label: "Low", value: "low" },
  { label: "Normal", value: "normal" },
  { label: "High", value: "high" },
  { label: "Urgent", value: "urgent" },
];

type TaskEditorSheetProps = {
  focusCount: number;
  open: boolean;
  projects: BoardProject[];
  task: BoardTask;
  onOpenChange: (open: boolean) => void;
  onSave: (input: TaskDetailsInput) => Promise<boolean>;
};

export function TaskEditorSheet({
  focusCount,
  open,
  projects,
  task,
  onOpenChange,
  onSave,
}: TaskEditorSheetProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [tags, setTags] = useState(task.tags.join(", "));
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [spaceKind, setSpaceKind] = useState(task.spaceKind);
  const [projectId, setProjectId] = useState(task.projectId ?? "none");
  const [creationSource, setCreationSource] = useState(task.creationSource);
  const [isFocus, setIsFocus] = useState(task.isFocus);
  const [isSaving, setIsSaving] = useState(false);
  const [checklistTitle, setChecklistTitle] = useState("");
  const [checklist, setChecklist] = useState<
    { id: string; title: string; complete: boolean; pending?: boolean }[]
  >([]);
  const [events, setEvents] = useState<
    { id: string; eventType: string; createdAt: string }[]
  >([]);
  const [extrasLoading, setExtrasLoading] = useState(true);
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<
    "none" | RecurrenceFrequency
  >("none");
  const [recurrenceInterval, setRecurrenceInterval] = useState(2);
  const [recurrenceDirty, setRecurrenceDirty] = useState(false);
  const [recurrenceSaving, setRecurrenceSaving] = useState(false);
  const [recurrenceError, setRecurrenceError] = useState<string | null>(null);

  const availableProjects = projects.filter(
    (project) => project.spaceKind === spaceKind,
  );

  useEffect(() => {
    let active = true;
    void getTaskExtras({ taskId: task.id }).then((extras) => {
      if (!active) return;
      setChecklist(extras.checklist);
      setEvents(extras.events);
      setRecurrenceFrequency(
        (extras.recurrence?.frequency as RecurrenceFrequency | undefined) ??
          "none",
      );
      setRecurrenceInterval(extras.recurrence?.interval ?? 2);
      setRecurrenceDirty(false);
      setExtrasLoading(false);
    });
    return () => {
      active = false;
    };
  }, [task.id]);

  async function saveRecurrence() {
    setRecurrenceError(null);
    setRecurrenceSaving(true);
    try {
      const result = await saveRecurrenceRule({
        taskId: task.id,
        frequency: recurrenceFrequency === "none" ? null : recurrenceFrequency,
        interval: recurrenceFrequency === "custom" ? recurrenceInterval : 1,
      });
      setEvents((current) => [result.event, ...current].slice(0, 20));
      setRecurrenceDirty(false);
    } catch {
      setRecurrenceError("The recurrence rule could not be saved.");
    } finally {
      setRecurrenceSaving(false);
    }
  }

  async function addChecklist() {
    const title = checklistTitle.trim();
    if (!title) return;
    const temporaryId = `optimistic-${crypto.randomUUID()}`;

    setChecklistError(null);
    setChecklistTitle("");
    setChecklist((current) => [
      ...current,
      { id: temporaryId, title, complete: false, pending: true },
    ]);

    try {
      const result = await addChecklistItem({ taskId: task.id, title });
      setChecklist((current) =>
        current.map((item) => (item.id === temporaryId ? result.item : item)),
      );
      setEvents((current) => [result.event, ...current].slice(0, 20));
    } catch {
      setChecklist((current) =>
        current.filter((item) => item.id !== temporaryId),
      );
      setChecklistTitle(title);
      setChecklistError("The checklist item could not be saved.");
    }
  }

  async function toggleChecklist(itemId: string, complete: boolean) {
    const previous = checklist.find((item) => item.id === itemId);
    if (!previous || previous.pending) return;
    setChecklistError(null);
    setChecklist((current) =>
      current.map((item) =>
        item.id === itemId ? { ...item, complete } : item,
      ),
    );
    try {
      const event = await toggleChecklistItem({ itemId, complete });
      setEvents((current) => [event, ...current].slice(0, 20));
    } catch {
      setChecklist((current) =>
        current.map((item) => (item.id === itemId ? previous : item)),
      );
      setChecklistError("The checklist change could not be saved.");
    }
  }

  async function removeChecklist(itemId: string) {
    const itemIndex = checklist.findIndex((item) => item.id === itemId);
    const previous = checklist[itemIndex];
    if (!previous || previous.pending) return;
    setChecklistError(null);
    setChecklist((current) => current.filter((item) => item.id !== itemId));
    try {
      const event = await deleteChecklistItem({ itemId });
      setEvents((current) => [event, ...current].slice(0, 20));
    } catch {
      setChecklist((current) => {
        const restored = [...current];
        restored.splice(itemIndex, 0, previous);
        return restored;
      });
      setChecklistError("The checklist item could not be deleted.");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    setIsSaving(true);
    const saved = await onSave({
      taskId: task.id,
      title,
      description,
      status,
      priority,
      tags: Array.from(
        new Set(
          tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        ),
      ),
      dueDate: dueDate || null,
      projectId: projectId === "none" ? null : projectId,
      spaceKind,
      creationSource,
      isFocus,
    });
    setIsSaving(false);
    if (saved) onOpenChange(false);
  }

  function changeSpace(nextSpace: BoardSpaceKind) {
    setSpaceKind(nextSpace);
    setProjectId("none");
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full sm:max-w-lg">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Edit task</SheetTitle>
          <SheetDescription className="sr-only">
            Edit task details and organization.
          </SheetDescription>
        </SheetHeader>

        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
          <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-6">
            <div className="space-y-2">
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                maxLength={240}
                onChange={(event) => setTitle(event.target.value)}
                required
                value={title}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-description">Description</Label>
              <Textarea
                id="task-description"
                maxLength={10_000}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add context, links, or acceptance notes"
                rows={5}
                value={description}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="task-status">Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as BoardTaskStatus)}
                >
                  <SelectTrigger className="w-full" id="task-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-priority">Priority</Label>
                <Select
                  value={priority}
                  onValueChange={(value) =>
                    setPriority(value as BoardTaskPriority)
                  }
                >
                  <SelectTrigger className="w-full" id="task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {priorityOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Space</Label>
              <div className="grid grid-cols-2 rounded-lg border p-1">
                {(["work", "personal"] as const).map((kind) => (
                  <Button
                    className={cn(
                      "capitalize",
                      spaceKind === kind && "bg-muted",
                    )}
                    key={kind}
                    onClick={() => changeSpace(kind)}
                    type="button"
                    variant="ghost"
                  >
                    {kind}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-project">Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="w-full" id="task-project">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No project</SelectItem>
                  {availableProjects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-h-12 items-center justify-between gap-4 border-y py-3">
              <Label htmlFor="task-focus">Focus Three</Label>
              <Switch
                checked={isFocus}
                disabled={!isFocus && focusCount >= 3}
                id="task-focus"
                onCheckedChange={setIsFocus}
              />
            </div>
            {!isFocus && focusCount >= 3 ? (
              <p className="text-muted-foreground -mt-3 text-xs">
                Focus Three is full.
              </p>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="task-tags">Tags</Label>
              <Input
                id="task-tags"
                onChange={(event) => setTags(event.target.value)}
                placeholder="launch, customer, follow-up"
                value={tags}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="task-due-date">Due date</Label>
                <Input
                  id="task-due-date"
                  onChange={(event) => setDueDate(event.target.value)}
                  type="date"
                  value={dueDate}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-source">Creation source</Label>
                <Input
                  id="task-source"
                  maxLength={80}
                  onChange={(event) => setCreationSource(event.target.value)}
                  required
                  value={creationSource}
                />
              </div>
            </div>

            <section className="space-y-3 border-t pt-5">
              <div className="flex items-center gap-2">
                <Repeat2
                  aria-hidden="true"
                  className="text-muted-foreground size-4"
                />
                <h3 className="text-sm font-medium">Recurrence</h3>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-44 flex-1 space-y-2">
                  <Label htmlFor="task-recurrence">Repeat</Label>
                  <Select
                    disabled={extrasLoading}
                    value={recurrenceFrequency}
                    onValueChange={(value) => {
                      setRecurrenceFrequency(
                        value as "none" | RecurrenceFrequency,
                      );
                      setRecurrenceDirty(true);
                    }}
                  >
                    <SelectTrigger className="w-full" id="task-recurrence">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Does not repeat</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekdays">Every weekday</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="custom">Custom interval</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {recurrenceFrequency === "custom" ? (
                  <div className="w-28 space-y-2">
                    <Label htmlFor="task-recurrence-interval">
                      Interval (days)
                    </Label>
                    <Input
                      id="task-recurrence-interval"
                      max={365}
                      min={1}
                      onChange={(event) => {
                        setRecurrenceInterval(
                          Math.max(1, Number(event.target.value) || 1),
                        );
                        setRecurrenceDirty(true);
                      }}
                      type="number"
                      value={recurrenceInterval}
                    />
                  </div>
                ) : null}
                <Button
                  disabled={
                    extrasLoading || recurrenceSaving || !recurrenceDirty
                  }
                  onClick={() => void saveRecurrence()}
                  type="button"
                  variant="outline"
                >
                  {recurrenceSaving ? "Saving" : "Apply"}
                </Button>
              </div>
              {recurrenceError ? (
                <p className="text-destructive text-xs" role="alert">
                  {recurrenceError}
                </p>
              ) : null}
            </section>

            <section className="space-y-3 border-t pt-5">
              <div>
                <h3 className="text-sm font-medium">Checklist</h3>
                <p className="text-muted-foreground mt-1 text-xs">
                  {checklist.filter((item) => item.complete).length} of{" "}
                  {checklist.length} complete
                </p>
              </div>
              <div className="flex gap-2">
                <Input
                  aria-label="Checklist item"
                  maxLength={240}
                  onChange={(event) => setChecklistTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addChecklist();
                    }
                  }}
                  placeholder="Add checklist item"
                  value={checklistTitle}
                />
                <Button
                  aria-label="Add checklist item"
                  disabled={!checklistTitle.trim()}
                  onClick={() => void addChecklist()}
                  size="icon"
                  type="button"
                >
                  <Plus aria-hidden="true" />
                </Button>
              </div>
              <div className="divide-y">
                {checklist.map((item) => (
                  <div className="flex items-center gap-2 py-2" key={item.id}>
                    <Button
                      aria-label={
                        item.complete
                          ? `Reopen ${item.title}`
                          : `Complete ${item.title}`
                      }
                      disabled={item.pending}
                      onClick={() => toggleChecklist(item.id, !item.complete)}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      {item.complete ? (
                        <CheckCircle2 aria-hidden="true" />
                      ) : (
                        <Circle aria-hidden="true" />
                      )}
                    </Button>
                    <span
                      className={cn(
                        "min-w-0 flex-1 text-sm",
                        item.complete && "text-muted-foreground line-through",
                      )}
                    >
                      {item.title}
                    </span>
                    <Button
                      aria-label={`Delete ${item.title}`}
                      disabled={item.pending}
                      onClick={() => removeChecklist(item.id)}
                      size="icon-sm"
                      title="Delete checklist item"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                ))}
                {!extrasLoading && checklist.length === 0 ? (
                  <p className="text-muted-foreground py-3 text-xs">
                    No checklist items.
                  </p>
                ) : null}
              </div>
              {checklistError ? (
                <p className="text-destructive text-xs" role="alert">
                  {checklistError}
                </p>
              ) : null}
            </section>

            <section className="space-y-3 border-t pt-5">
              <h3 className="text-sm font-medium">Activity</h3>
              <div className="space-y-2">
                {events.map((event) => (
                  <div
                    className="flex items-center justify-between gap-3 text-xs"
                    key={event.id}
                  >
                    <span className="capitalize">
                      {event.eventType.replaceAll("_", " ")}
                    </span>
                    <time className="text-muted-foreground shrink-0">
                      {new Intl.DateTimeFormat("en", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(new Date(event.createdAt))}
                    </time>
                  </div>
                ))}
                {!extrasLoading && events.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    No activity recorded.
                  </p>
                ) : null}
              </div>
            </section>
          </div>

          <SheetFooter className="border-t">
            <Button disabled={isSaving || !title.trim()} type="submit">
              <Save aria-hidden="true" />
              {isSaving ? "Saving" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
