"""Worker host entrypoint. Boots, reports registered capabilities and VulnRevealer readiness."""

import logging

from shared.registry import REGISTRY
from shared.settings import get_settings
from workers.security import VulnRevealerWorker

logger = logging.getLogger("asap.workers")


def main() -> int:
    """Start the worker host and report registered capabilities without executing scans."""
    settings = get_settings()
    logging.basicConfig(level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    logger.info("worker host '%s' starting in '%s'", settings.host_name, settings.environment)
    for descriptor in REGISTRY:
        logger.info("registered worker: %s -> %s", descriptor.name, ", ".join(descriptor.handles))
    vr_worker = VulnRevealerWorker(sandbox_image=settings.sandbox_image)
    logger.info(
        "VulnRevealer worker ready: handles=%s default_isolation=%s",
        ", ".join(vr_worker.handles),
        settings.default_isolation_mode,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
