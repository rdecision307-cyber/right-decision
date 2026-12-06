FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
RUN mkdir -p /app/data

ENV RIGHT_DECISION_DB_PATH=/app/data/decisions.sqlite3
ENV RIGHT_DECISION_REQUIRE_AUTH=true

EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]