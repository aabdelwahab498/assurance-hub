/**
 * Background job engine — realistic enterprise workflow simulation.
 *
 * Long-running platform actions (scan, execution, AI analysis, report build,
 * release evaluation) are modelled as jobs that transition through the full
 * lifecycle and stream progress to subscribers. The contract mirrors the
 * server-sent-events surface the ASP.NET Core API will expose.
 */
import type { ID, ISODateString } from "@/shared/types";

export const JobPhase = {
  Queued: "queued",
  Initializing: "initializing",
  Running: "running",
  Processing: "processing",
  AiAnalysis: "ai-analysis",
  Completed: "completed",
  ReportReady: "report-ready",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;
export type JobPhase = (typeof JobPhase)[keyof typeof JobPhase];

export const JOB_PHASE_SEQUENCE: JobPhase[] = [
  JobPhase.Queued,
  JobPhase.Initializing,
  JobPhase.Running,
  JobPhase.Processing,
  JobPhase.AiAnalysis,
  JobPhase.Completed,
  JobPhase.ReportReady,
];

export const JOB_PHASE_LABEL: Record<JobPhase, string> = {
  queued: "Queued",
  initializing: "Initializing",
  running: "Running",
  processing: "Processing results",
  "ai-analysis": "AI analysis",
  completed: "Completed",
  "report-ready": "Report ready",
  failed: "Failed",
  cancelled: "Cancelled",
};

export interface JobLogEntry {
  at: ISODateString;
  phase: JobPhase;
  message: string;
  level: "info" | "warn" | "error" | "success";
}

export interface Job {
  id: ID;
  kind: string;
  label: string;
  target?: string;
  phase: JobPhase;
  progress: number;
  startedAt: ISODateString;
  updatedAt: ISODateString;
  finishedAt?: ISODateString;
  href?: string;
  error?: string;
  logs: JobLogEntry[];
}

export interface StartJobInput {
  kind: string;
  label: string;
  target?: string;
  href?: string;
  /** Total simulated duration in ms. */
  durationMs?: number;
}

export interface JobService {
  start(input: StartJobInput): Job;
  get(id: ID): Job | undefined;
  list(): Job[];
  active(): Job[];
  cancel(id: ID): void;
  clearFinished(): void;
  subscribe(listener: (jobs: Job[]) => void): () => void;
  subscribeToJob(id: ID, listener: (job: Job) => void): () => void;
}

const PHASE_MESSAGE: Record<JobPhase, string> = {
  queued: "Job accepted and queued on the orchestration bus.",
  initializing: "Provisioning workers and resolving configuration.",
  running: "Executing checks against the selected target.",
  processing: "Normalizing results and deduplicating findings.",
  "ai-analysis": "AI engine correlating findings and scoring risk.",
  completed: "All stages completed successfully.",
  "report-ready": "Report generated and available for download.",
  failed: "Job terminated with an unrecoverable error.",
  cancelled: "Job cancelled by an operator.",
};

function nowIso() {
  return new Date().toISOString();
}

function createJobService(): JobService {
  const jobs = new Map<ID, Job>();
  const timers = new Map<ID, ReturnType<typeof setTimeout>>();
  const listeners = new Set<(jobs: Job[]) => void>();
  const jobListeners = new Map<ID, Set<(job: Job) => void>>();
  let counter = 0;

  const snapshot = () =>
    [...jobs.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const emit = (job?: Job) => {
    const all = snapshot();
    listeners.forEach((l) => l(all));
    if (job) jobListeners.get(job.id)?.forEach((l) => l({ ...job }));
  };

  const advance = (id: ID, index: number, step: number) => {
    const job = jobs.get(id);
    if (!job || job.phase === JobPhase.Cancelled) return;
    const phase = JOB_PHASE_SEQUENCE[index];
    job.phase = phase;
    job.progress = Math.round(((index + 1) / JOB_PHASE_SEQUENCE.length) * 100);
    job.updatedAt = nowIso();
    job.logs = [
      ...job.logs,
      {
        at: job.updatedAt,
        phase,
        message: PHASE_MESSAGE[phase],
        level: phase === JobPhase.ReportReady ? "success" : "info",
      },
    ];
    if (phase === JobPhase.ReportReady) {
      job.finishedAt = job.updatedAt;
      job.progress = 100;
      emit(job);
      return;
    }
    emit(job);
    const timer = setTimeout(() => advance(id, index + 1, step), step);
    timers.set(id, timer);
  };

  return {
    start(input) {
      counter += 1;
      const id = `job-${Date.now().toString(36)}-${counter}`;
      const duration = input.durationMs ?? 9_000;
      const step = Math.max(500, Math.round(duration / JOB_PHASE_SEQUENCE.length));
      const job: Job = {
        id,
        kind: input.kind,
        label: input.label,
        target: input.target,
        href: input.href,
        phase: JobPhase.Queued,
        progress: 0,
        startedAt: nowIso(),
        updatedAt: nowIso(),
        logs: [],
      };
      jobs.set(id, job);
      emit(job);
      const timer = setTimeout(() => advance(id, 0, step), 200);
      timers.set(id, timer);
      return { ...job };
    },
    get: (id) => {
      const job = jobs.get(id);
      return job ? { ...job } : undefined;
    },
    list: snapshot,
    active: () =>
      snapshot().filter(
        (j) =>
          j.phase !== JobPhase.ReportReady &&
          j.phase !== JobPhase.Failed &&
          j.phase !== JobPhase.Cancelled,
      ),
    cancel(id) {
      const job = jobs.get(id);
      if (!job) return;
      const timer = timers.get(id);
      if (timer) clearTimeout(timer);
      timers.delete(id);
      job.phase = JobPhase.Cancelled;
      job.finishedAt = nowIso();
      job.updatedAt = job.finishedAt;
      job.logs = [
        ...job.logs,
        { at: job.updatedAt, phase: JobPhase.Cancelled, message: PHASE_MESSAGE.cancelled, level: "warn" },
      ];
      emit(job);
    },
    clearFinished() {
      for (const [id, job] of jobs) {
        if (job.finishedAt) jobs.delete(id);
      }
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(snapshot());
      return () => listeners.delete(listener);
    },
    subscribeToJob(id, listener) {
      const set = jobListeners.get(id) ?? new Set();
      set.add(listener);
      jobListeners.set(id, set);
      const current = jobs.get(id);
      if (current) listener({ ...current });
      return () => {
        set.delete(listener);
        if (!set.size) jobListeners.delete(id);
      };
    },
  };
}

export const jobService: JobService = createJobService();
