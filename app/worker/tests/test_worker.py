import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORKER_PATH = ROOT / 'worker.py'
spec = importlib.util.spec_from_file_location('worker_module', WORKER_PATH)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)


def test_process_operation_uppercase():
    assert worker.process_operation('uppercase', 'hello') == 'HELLO'


def test_process_operation_invalid_operation():
    try:
        worker.process_operation('unknown', 'hello')
    except ValueError as exc:
        assert 'Unsupported operation' in str(exc)
    else:
        raise AssertionError('Expected ValueError for unsupported operation')
