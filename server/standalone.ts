import dotenv from 'dotenv';
import { createServer } from './app.js';

dotenv.config();

const PORT = parseInt(process.env.API_PORT || '3001', 10);

async function main() {
  const app = await createServer();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[UMKM Creative Studio] Server running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
