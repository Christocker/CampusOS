import { EventCard } from "@/components/items/EventCard";
import { TaskCard } from "@/components/tasks/TaskCard";
import type { SubjectOption } from "@/lib/constants";
import { timingOf, type Item } from "@/lib/items";

/** Tasks, exams and events in one list. */
export function ItemList({ items, completionMap, subjects }: { items: Item[]; completionMap: Map<string, boolean>; subjects: SubjectOption[] }) {
  return (
    <div className="glass rows rows-long overflow-hidden">
      {items.map((i) =>
        i.event ? (
          <EventCard key={i.event.id} event={i.event} past={timingOf(i, false) === "done"} subjects={subjects} />
        ) : (
          <TaskCard key={i.task.id} task={i.task} completed={completionMap.get(i.task.id) === true} />
        ),
      )}
    </div>
  );
}
