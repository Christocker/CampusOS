"use client";

import dynamic from "next/dynamic";

/**
 * Form sheets load on demand, so pages ship without their code. Navigation
 * calls preloadForms() once the app is idle, which makes opening them instant.
 */
const item = () => import("@/components/items/ItemFormModal").then((m) => m.ItemFormModal);
const subject = () => import("@/components/subjects/SubjectFormModal").then((m) => m.SubjectFormModal);
const group = () => import("@/components/groups/GroupFormModal").then((m) => m.GroupFormModal);
const groupTask = () => import("@/components/groups/GroupTaskFormModal").then((m) => m.GroupTaskFormModal);
const classTime = () => import("@/components/schedule/ClassFormModal").then((m) => m.ClassFormModal);

export const ItemFormModal = dynamic(item);
export const SubjectFormModal = dynamic(subject);
export const GroupFormModal = dynamic(group);
export const GroupTaskFormModal = dynamic(groupTask);
export const ClassFormModal = dynamic(classTime);

export function preloadForms() {
  // A failed preload is harmless: opening the form requests it again.
  void Promise.all([item(), subject(), group()]).catch(() => {});
}
