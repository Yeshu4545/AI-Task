import os
import json
import time
import sys
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient
from redis import Redis
from bson import ObjectId

for env_path in [Path('.env'), Path('app/backend/.env'), Path('app/worker/.env')]:
    if env_path.exists():
        load_dotenv(env_path, override=False)

mongo_uri = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI') or 'mongodb://127.0.0.1:27017/ai-task-platform'
redis_url = os.getenv('REDIS_URL', 'redis://127.0.0.1:6379')
db_name = os.getenv('MONGODB_DB', 'ai-task-platform')

client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
db = client[db_name]
redis_client = Redis.from_url(redis_url, socket_timeout=10, socket_connect_timeout=10, retry_on_timeout=True)

user_id = ObjectId('64f000000000000000000001')

task_doc = {
    'userId': user_id,
    'operation': 'uppercase',
    'input': 'verify-worker',
    'status': 'pending',
    'logs': ['Queued for verification'],
    'createdAt': time.time(),
}
result = db.tasks.insert_one(task_doc)
job_id = str(result.inserted_id)
redis_client.lpush('task_queue', json.dumps({'taskId': job_id}))
print('Inserted task', job_id)

for _ in range(15):
    updated = db.tasks.find_one({'_id': result.inserted_id})
    status = updated.get('status')
    print('Status now:', status)
    if status in {'success', 'failed'}:
        print('Result:', updated.get('result'))
        print('Logs:', updated.get('logs'))
        break
    time.sleep(1)
else:
    raise SystemExit('Task did not finish in time')
