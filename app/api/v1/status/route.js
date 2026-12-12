import { query } from "../../../../infra/database.js";

export async function GET() {
  const versionResult = await query("SHOW server_version;");
  const maxConnectionsResult = await query("SHOW max_connections;");
  const openedConnectionsResult = await query(
    "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = $1;",
    [process.env.POSTGRES_DB],
  );

  return Response.json({
    updated_at: new Date().toISOString(),
    dependencies: {
      database: {
        version: versionResult.rows[0].server_version,
        max_connections: Number(maxConnectionsResult.rows[0].max_connections),
        opened_connections: openedConnectionsResult.rows[0].count,
      },
    },
  });
}
