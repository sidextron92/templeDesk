"use client";

import { Archive, Save } from "lucide-react";
import { useState } from "react";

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
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { BoardProject, BoardSpaceKind } from "@/lib/tasks/types";

type ProjectManagerSheetProps = {
  open: boolean;
  projects: BoardProject[];
  onArchive: (projectId: string) => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
  onUpdate: (input: {
    projectId: string;
    name: string;
    spaceKind: BoardSpaceKind;
  }) => Promise<boolean>;
};

function ProjectRow({
  project,
  onArchive,
  onUpdate,
}: Pick<ProjectManagerSheetProps, "onArchive" | "onUpdate"> & {
  project: BoardProject;
}) {
  const [name, setName] = useState(project.name);
  const [spaceKind, setSpaceKind] = useState(project.spaceKind);
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    if (!name.trim()) return;
    setIsSaving(true);
    await onUpdate({ projectId: project.id, name, spaceKind });
    setIsSaving(false);
  }

  async function archive() {
    if (!window.confirm(`Archive ${project.name}?`)) return;
    setIsSaving(true);
    await onArchive(project.id);
    setIsSaving(false);
  }

  return (
    <div className="space-y-3 border-b py-4 last:border-b-0">
      <div className="space-y-2">
        <Label htmlFor={`project-name-${project.id}`}>Name</Label>
        <Input
          id={`project-name-${project.id}`}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`project-space-${project.id}`}>Space</Label>
        <Select
          value={spaceKind}
          onValueChange={(value) => setSpaceKind(value as BoardSpaceKind)}
        >
          <SelectTrigger className="w-full" id={`project-space-${project.id}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="work">Work</SelectItem>
            <SelectItem value="personal">Personal</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-between gap-2">
        <Button
          aria-label={`Archive ${project.name}`}
          disabled={isSaving}
          onClick={archive}
          title="Archive project"
          type="button"
          variant="ghost"
        >
          <Archive aria-hidden="true" />
          Archive
        </Button>
        <Button
          disabled={isSaving || !name.trim()}
          onClick={save}
          type="button"
        >
          <Save aria-hidden="true" />
          Save
        </Button>
      </div>
    </div>
  );
}

export function ProjectManagerSheet({
  open,
  projects,
  onArchive,
  onOpenChange,
  onUpdate,
}: ProjectManagerSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:w-full sm:max-w-md">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Manage projects</SheetTitle>
          <SheetDescription className="sr-only">
            Rename, archive, or move projects between spaces.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          {projects.length ? (
            projects.map((project) => (
              <ProjectRow
                key={project.id}
                onArchive={onArchive}
                onUpdate={onUpdate}
                project={project}
              />
            ))
          ) : (
            <p className="text-muted-foreground py-8 text-sm">
              No active projects in this space.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
