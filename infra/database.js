import { Client } from "pg";

function getClientConfig() {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL, ssl: true };
  }

  return {
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  };
}

export async function query(text, values) {
  const client = new Client(getClientConfig());

  await client.connect();
  try {
    return await client.query(text, values);
  } finally {
    await client.end();
  }
}
