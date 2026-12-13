# ---- Stage 1: build the Vite frontend ----
FROM node:20-alpine AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: Python runtime ----
FROM python:3.12-slim
WORKDIR /app

COPY backend/requirements.txt .
RUN pip install \
    --no-cache-dir \
    --default-timeout=300 \
    --retries=10 \
    -r requirements.txt

COPY backend/ .
COPY --from=frontend /build/dist ./static

# non-root user (numeric UID so Kubernetes can verify runAsNonRoot)
RUN useradd --system --uid 10001 appuser && chown -R 10001:0 /app
USER 10001

EXPOSE 8080
# Single worker preserves shared in-memory MTSEngine state across requests
CMD ["gunicorn", "--worker-class", "uvicorn.workers.UvicornWorker", "--bind", "0.0.0.0:8080", "--workers", "1", "main:app"]
