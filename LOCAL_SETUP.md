# Local setup guide

## 1. Prerequisites
- Install Node.js and npm
- Install Python 3
- Install MongoDB locally or use Docker Compose
- Install Redis locally or use Docker Compose

## 2. Environment files
Create a real local environment file from the examples:

```bash
copy .env.example .env
copy app\backend\.env.example app\backend\.env
copy app\frontend\.env.example app\frontend\.env
copy app\worker\.env.example app\worker\.env
```

Then edit the values as needed.

## 3. Start services
### Backend
```bash
cd app/backend
npm install
npm run dev
```

### Frontend
```bash
cd app/frontend
npm install
npm run dev
```

### Worker
```bash
cd app/worker
pip install -r requirements.txt
python worker.py
```

### Redis and MongoDB
Use the local binaries you already started, or use Docker Compose:
```bash
docker compose up -d mongo redis
```

## 4. Verify the app
Open http://localhost:5173 and sign up/login.
Submit a task and confirm it transitions from pending to success/failed.
