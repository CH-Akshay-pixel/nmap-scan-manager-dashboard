FROM python:3.12-slim-bookworm

WORKDIR /srv
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN apt-get update && apt-get install -y --no-install-recommends nmap \
    && rm -rf /var/lib/apt/lists/* && useradd --create-home scanner
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app/ app/
COPY sample_data/ sample_data/
RUN chmod -R a+rX,go-w app sample_data
USER scanner
EXPOSE 8010
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8010"]
