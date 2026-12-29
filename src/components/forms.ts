"use client";

import dynamic from "next/dynamic";

/**
 * Form sheets load on demand, so pages ship without their code. Navigation
 * calls preloadForms() once the app is idle, which makes opening them instant.
 */
const task = () => import("@/components/tasks/TaskFormModal").then((m) => m.TaskFormModal);
const subject = () => import("@/components/subjects/SubjectFormModal").then((m) => m.SubjectFormModal);
const event = () => import("@/components/calendar/EventFormModal").then((m) => m.EventFormModal);
const group = () => import("@/components/groups/GroupFormModal").then((m) => m.GroupFormModal);
const groupTask = () => import("@/components/groups/GroupTaskFormModal").then((m) => m.GroupTaskFormModal);

export const TaskFormModal = dynamic(task);
export const SubjectFormModal = dynamic(subject);
export const EventFormModal = dynamic(event);
export const GroupFormModal = dynamic(group);
export const GroupTaskFormModal = dynamic(groupTask);

export function preloadForms() {
  // A failed preload is harmless: opening the form requests it again.
  void Promise.all([task(), subject(), event(), group()]).catch(() => {});
}
