import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { createEventAction } from "@/features/calendar/actions";
import { createSubjectAction } from "@/features/subjects/actions";
import { createTaskAction } from "@/features/tasks/actions";

/**
 * Saves a card from the Ask page. It goes through the same code as the normal
 * forms, so the same checks, permissions and notifications apply.
 */
export async function POST(request: Request) {
  if (!(await requireUser())) return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const kind = form?.get("kind");

  let result;
  if (form && kind === "task") {
    result = await createTaskAction({}, form);
  } else if (form && kind === "subject") {
    result = await createSubjectAction({}, form);
  } else if (form && (kind === "exam" || kind === "event")) {
    form.set("type", kind.toUpperCase());
    if (!form.get("startTime")) form.set("allDay", "on");
    result = await createEventAction({}, form);
  } else {
    return NextResponse.json({ error: "Please check the card and try again." }, { status: 400 });
  }
  return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: result.error }, { status: 400 });
}
