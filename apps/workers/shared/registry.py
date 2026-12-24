"""Static worker registry declaring supported Assurance Hub job types."""

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class WorkerDescriptor:
    """Declares a worker package and the job types it handles."""

    name: str
    package: str
    handles: tuple[str, ...]


REGISTRY: tuple[WorkerDescriptor, ...] = (
    WorkerDescriptor("crawler", "workers.crawler", ("crawl.site",)),
    WorkerDescriptor("playwright", "workers.playwright", ("test.execute",)),
    WorkerDescriptor("lighthouse", "workers.lighthouse", ("audit.performance",)),
    WorkerDescriptor("seo", "workers.seo", ("audit.seo",)),
    WorkerDescriptor("security", "workers.security", ("scan.security", "scan.reverify")),
    WorkerDescriptor("reports", "workers.reports", ("report.generate",)),
    WorkerDescriptor("accessibility", "workers.accessibility", ("audit.accessibility",)),
    WorkerDescriptor("scheduler", "workers.scheduler", ("schedule.tick",)),
)
