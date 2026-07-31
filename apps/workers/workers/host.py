"""Worker host entrypoint. Boots, reports registered capabilities, and exits cleanly."""

import logging

from shared.registry import REGISTRY
from shared.settings import get_settings

logger = logging.getLogger("asap.workers")


def main() -> int:
    """Start the worker host. No queue is consumed and no job is executed in Volume 1."""
    settings = get_settings()
    logging.basicConfig(level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    logger.info("worker host '%s' starting in '%s'", settings.host_name, settings.environment)
    for descriptor in REGISTRY:
        logger.info("registered worker: %s -> %s", descriptor.name, ", ".join(descriptor.handles))
    logger.info("bootstrap complete; no job runtime is attached in Volume 1")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
