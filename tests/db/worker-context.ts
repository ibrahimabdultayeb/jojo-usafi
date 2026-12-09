import { inject } from "vitest";
import { assertWorkerDescriptor, workerFetch } from "../../scripts/lib/worker-session.mjs";
import { DEV_PROJECT_REF } from "../../scripts/lib/target-verify.mjs";

export interface WorkerDescriptor {
  url: string;
  token: string;
  target: { projectRef: string; appOrigin: string };
}
declare module "vitest" {
  export interface ProvidedContext { qaSession: WorkerDescriptor }
}
export function verifiedWorkerContext(): WorkerDescriptor {
  let descriptor: WorkerDescriptor;
  try { descriptor = inject("qaSession"); }
  catch { throw new Error("BLOCKED: session.missing"); }
  assertWorkerDescriptor(descriptor);
  if (descriptor.target.projectRef !== DEV_PROJECT_REF ||
      process.env.NEXT_PUBLIC_SUPABASE_URL !== `https://${DEV_PROJECT_REF}.supabase.co` ||
      process.env.APP_ENV !== "staging" ||
      process.env.BASE_URL !== descriptor.target.appOrigin ||
      process.env.QA_APP_ORIGIN !== descriptor.target.appOrigin) {
    throw new Error("BLOCKED: session.worker-target");
  }
  return descriptor;
}
export function verifiedWorkerFetch(): typeof fetch {
  return workerFetch(verifiedWorkerContext()) as typeof fetch;
}
