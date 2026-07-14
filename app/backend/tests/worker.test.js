const test = require('node:test');
const assert = require('node:assert/strict');
const { getPythonCommand } = require('../src/utils/worker');

test('returns a python command for the current platform', () => {
  const result = getPythonCommand();
  assert.ok(result.command);
  assert.ok(Array.isArray(result.args));
});

test('uses py -3 on Windows', () => {
  const originalPlatform = process.platform;
  Object.defineProperty(process, 'platform', { value: 'win32' });

  try {
    const result = getPythonCommand();
    assert.equal(result.command, 'py');
    assert.deepEqual(result.args, ['-3']);
  } finally {
    Object.defineProperty(process, 'platform', { value: originalPlatform });
  }
});
