# Slim base image keeps the final image small (good for free-tier hosting)
FROM python:3.11-slim

# Prevents Python from buffering stdout/stderr - logs show up immediately
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Install OS packages needed to build psycopg2 (Postgres driver), then
# remove the build tools afterwards to keep the image small.
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first (separate layer = better Docker caching;
# this layer only re-runs if requirements.txt changes, not on every code edit)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Now copy the actual application code
COPY app ./app

# Run as a non-root user for better container security
RUN useradd -m appuser
USER appuser

EXPOSE 8000

# In production, hosting platforms (Render/Railway) inject a $PORT env var.
# This shell form lets us fall back to 8000 for local/docker-compose use.
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
