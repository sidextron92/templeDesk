import { TaskBoard } from "@/components/tasks/task-board";
import { requireProfile } from "@/lib/auth";
import { getBoardData } from "@/lib/tasks/queries";
import { generateRecurringTasks } from "@/lib/tasks/recurrence-service";

export default async function PersonalPage() {
  const profile = await requireProfile();
  await generateRecurringTasks(profile.id, "personal");
  const board = await getBoardData(profile.id, "personal");

  return (
    <TaskBoard
      initialProjectCatalog={board.projectCatalog}
      initialProjects={board.projects}
      initialTasks={board.tasks}
      owners={board.owners}
      spaceKind="personal"
    />
  );
}
