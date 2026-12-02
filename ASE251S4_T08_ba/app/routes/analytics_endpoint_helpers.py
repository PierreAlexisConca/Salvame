"""Helpers that bind analytics service methods to the shared endpoint executor."""

from typing import Any, Awaitable, Callable

from app.routes.analytics_common import _execute_analytics_endpoint

ServiceMethod = Callable[..., Awaitable[Any]]


async def execute_analytics_call(
    service_method: ServiceMethod,
    filters: Any,
    error_message: str,
    **options: Any,
) -> dict[str, Any]:
    """Run one analytics service method through the canonical endpoint executor.

    Args:
        service_method: Static service coroutine receiving ``filters``.
        filters: Parsed query filters forwarded to the service method.
        error_message: Sanitized message used when the service call fails.
        **options: Extra endpoint flags such as ``wrap_single_result``.

    Returns:
        Standard analytics response envelope with the service payload.

    Raises:
        HTTPException: Translated by ``_execute_analytics_endpoint``.
    """
    return await _execute_analytics_endpoint(
        service_method=lambda: service_method(filters),
        error_message=error_message,
        **options,
    )
