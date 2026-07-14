import json
import os
import time
from pathlib import Path
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import MongoClient
from redis import Redis

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

BASE_DIR = Path(__file__).resolve().parent
for env_path in [BASE_DIR / '.env', BASE_DIR.parent / '.env']:
    if env_path.exists() and load_dotenv:
        load_dotenv(env_path, override=False)

MONGO_URI = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI') or 'mongodb://127.0.0.1:27017/ai-task-platform'
REDIS_URL = os.getenv('REDIS_URL', 'redis://127.0.0.1:6379')
DB_NAME = os.getenv('MONGODB_DB', 'ai-task-platform')

print(f'Using Redis URL: {REDIS_URL}')
print(f'Using Mongo URI: {MONGO_URI}')

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db = client[DB_NAME]
redis_client = Redis.from_url(
    REDIS_URL,
    socket_timeout=10,
    socket_connect_timeout=10,
    retry_on_timeout=True,
    health_check_interval=10,
)

for _ in range(5):
    try:
        redis_client.ping()
        print('Redis connection OK')
        break
    except Exception as exc:
        print(f'Redis retry {exc}')
        time.sleep(1)
else:
    raise RuntimeError('Redis is unavailable for the worker')


def process_operation(operation, input_text):
    if operation == 'uppercase':
        return input_text.upper()
    if operation == 'lowercase':
        return input_text.lower()
    if operation == 'reverse':
        return input_text[::-1]
    if operation == 'wordcount':
        return str(len(input_text.split()))
    raise ValueError('Unsupported operation')


def main():
    while True:
        try:
            payload = redis_client.brpop('task_queue', timeout=5)
        except Exception as exc:
            print(f'Redis error: {exc}')
            time.sleep(2)
            continue
        if not payload:
            continue
        _, raw = payload
        try:
            job = json.loads(raw.decode('utf-8'))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            print(f'Invalid queue payload: {exc}')
            continue
        task_id = job.get('taskId')
        if not task_id:
            print('Queue payload missing taskId')
            continue
        try:
            object_id = ObjectId(task_id)
        except InvalidId:
            print(f'Ignoring invalid taskId: {task_id}')
            continue
        task_doc = db.tasks.find_one({'_id': object_id})
        if not task_doc:
            continue
        db.tasks.update_one({'_id': object_id}, {'$set': {'status': 'running', 'logs': ['Worker picked up task']}})
        try:
            result = process_operation(task_doc['operation'], task_doc['input'])
            db.tasks.update_one(
                {'_id': object_id},
                {'$set': {'status': 'success', 'result': result, 'logs': ['Worker picked up task', f'Processed: {task_doc["operation"]}']}}
            )
        except Exception as exc:
            db.tasks.update_one(
                {'_id': object_id},
                {'$set': {'status': 'failed', 'errorMessage': str(exc), 'logs': ['Worker picked up task', str(exc)]}}
            )
        time.sleep(1)


if __name__ == '__main__':
    main()
