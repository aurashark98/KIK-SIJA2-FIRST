import dotenv from 'dotenv';
dotenv.config();

process.env.NODE_ENV = 'test';

import { createServer } from '../server/app.js';
import { spawn } from 'node:child_process';
import path from 'node:path';

async function main() {
  const PORT = 3098;
  const app = await createServer();

  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`[Test Harness] Phase 3 Test Server started on http://127.0.0.1:${PORT}`);
  });

  try {
    // Wait briefly for server ready
    await new Promise((r) => setTimeout(r, 600));

    // Spawn test suite
    const testProc = spawn('node', ['tests/phase3-automated.test.mjs'], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        TEST_BASE_URL: `http://127.0.0.1:${PORT}`,
      },
      stdio: 'inherit',
      cwd: process.cwd(),
    });

    testProc.on('exit', (code) => {
      server.close(() => {
        console.log(`[Test Harness] Server closed. Exit code: ${code}`);
        process.exit(code || 0);
      });
    });
  } catch (err) {
    server.close();
    console.error('[Test Harness] Error:', err);
    process.exit(1);
  }
}

main();
