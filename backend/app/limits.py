"""Bound the request stream before multipart parsing can spool an oversized file."""

from starlette.responses import JSONResponse


class BodyTooLarge(Exception):
    pass


class RequestSizeLimit:
    def __init__(self, app, max_bytes=5_300_000):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        try:
            length = int(headers.get(b"content-length", b"0"))
        except ValueError:
            return await JSONResponse({"detail": "Tamaño de solicitud inválido."}, status_code=400)(
                scope, receive, send
            )
        if length > self.max_bytes:
            return await JSONResponse(
                {"detail": "La solicitud supera el tamaño permitido."}, status_code=413
            )(scope, receive, send)
        received = 0

        async def limited_receive():
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_bytes:
                    raise BodyTooLarge()
            return message

        try:
            return await self.app(scope, limited_receive, send)
        except BodyTooLarge:
            return await JSONResponse(
                {"detail": "La solicitud supera el tamaño permitido."}, status_code=413
            )(scope, receive, send)
