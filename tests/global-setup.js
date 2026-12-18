import { spawn } from "node:child_process";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

async function waitForServer(timeout = 30_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      await fetch(BASE_URL);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`O servidor não respondeu em ${BASE_URL}`);
}

export default async function setup({ provide }) {
  // `next start` roda em produção e não lê o .env.development sozinho.
  process.loadEnvFile(".env.development");

  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
    { stdio: "ignore" },
  );

  await waitForServer();
  provide("baseUrl", BASE_URL);

  return () => {
    server.kill();
  };
}
