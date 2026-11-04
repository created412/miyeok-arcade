# Playwright 공식 이미지: Chromium + 한글 포함 글꼴 + Python 3
FROM mcr.microsoft.com/playwright/python:v1.64.1-noble
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
ENV DATA_DIR=/var/data PORT=10000
EXPOSE 10000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
