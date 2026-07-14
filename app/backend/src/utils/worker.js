const { spawn } = require('child_process');
const path = require('path');

function getPythonCommand() {
  if (process.platform === 'win32') {
    return { command: 'py', args: ['-3'] };
  }
  return { command: 'python3', args: [] };
}

function launchWorker() {
  const workerDir = path.resolve(__dirname, '../../../worker');
  const { command, args } = getPythonCommand();
  const child = spawn(command, [...args, 'worker.py'], {
    cwd: workerDir,
    stdio: 'inherit',
    env: { ...process.env },
  });

  child.on('error', (error) => {
    console.error('Failed to start worker:', error.message);
  });

  child.on('exit', (code) => {
    if (code !== 0) {
      console.error(`Worker exited with code ${code}`);
    }
  });

  return child;
}

module.exports = { getPythonCommand, launchWorker };
