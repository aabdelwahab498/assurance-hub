import { useCallback, useEffect, useState } from "react";
import { jobService, type Job, type StartJobInput } from "@/services/core/jobs";

/** Live view of the background job engine (workflow simulation surface). */
export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>(() => jobService.list());

  useEffect(() => jobService.subscribe(setJobs), []);

  const start = useCallback((input: StartJobInput) => jobService.start(input), []);
  const cancel = useCallback((id: string) => jobService.cancel(id), []);
  const clearFinished = useCallback(() => jobService.clearFinished(), []);

  return {
    jobs,
    active: jobs.filter((j) => !j.finishedAt),
    start,
    cancel,
    clearFinished,
  } as const;
}

/** Subscribes to a single job so consoles can stream its phase and logs. */
export function useJob(id: string | undefined) {
  const [job, setJob] = useState<Job | undefined>(() => (id ? jobService.get(id) : undefined));

  useEffect(() => {
    if (!id) {
      setJob(undefined);
      return;
    }
    setJob(jobService.get(id));
    return jobService.subscribeToJob(id, setJob);
  }, [id]);

  return job;
}
