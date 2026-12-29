FROM python:3.12-slim AS prepared
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py ./
COPY routes ./routes
COPY services ./services
RUN mkdir uploads && chown 10001:10001 uploads
# Export one fresh filesystem layer instead of reusing damaged local base layers.
FROM scratch
COPY --from=prepared / /
WORKDIR /app
ENV PATH=/usr/local/bin:/usr/bin:/bin PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 LANG=C.UTF-8
USER 10001:10001
EXPOSE 8000
CMD ["uvicorn","demo:app","--host","0.0.0.0","--port","8000","--no-access-log"]
