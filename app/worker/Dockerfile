FROM python:3.12-slim AS build
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir --target /install -r requirements.txt
COPY worker.py ./

FROM python:3.12-slim AS runtime
WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY --from=build /install /usr/local/lib/python3.12/site-packages
COPY --from=build /app/worker.py /app/worker.py
RUN useradd --create-home --shell /bin/bash appuser && chown -R appuser /app
USER appuser
CMD ["python", "worker.py"]
