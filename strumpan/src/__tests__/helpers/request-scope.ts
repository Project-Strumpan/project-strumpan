// Must load first: exposes AsyncLocalStorage the way `next dev` / `next start` does.
import "next/dist/server/node-environment-baseline";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";

type WorkStore = Parameters<typeof workAsyncStorage.run>[0];
type WorkUnitStore = Parameters<typeof workUnitAsyncStorage.run>[0];

/**
 * Runs a route handler inside a minimal Next.js request scope so after() works outside `next dev`.
 * Scheduled after() tasks are collected, not run, so tests never send real email.
 * shortcut: relies on Next.js internals (next/dist/server/after/after.js), update if a Next upgrade breaks it.
 */
export async function withRequestScope<T>(fn: () => Promise<T>) {
  const afterTasks: unknown[] = [];
  const workStore = { afterContext: { after: (task: unknown) => afterTasks.push(task) } };
  const result = await workAsyncStorage.run(workStore as unknown as WorkStore, () =>
    workUnitAsyncStorage.run({} as WorkUnitStore, fn)
  );
  return { result, afterTasks };
}
