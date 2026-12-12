import { describe, expect, inject, test } from "vitest";

const baseUrl = inject("baseUrl");

describe("GET /api/v1/status", () => {
  test("retorna 200 com a data atual e o estado do banco", async () => {
    const response = await fetch(`${baseUrl}/api/v1/status`);
    const body = await response.json();

    expect(response.status).toBe(200);

    expect(new Date(body.updated_at).toISOString()).toBe(body.updated_at);

    expect(body.dependencies.database).toEqual({
      version: "19.0",
      max_connections: 100,
      opened_connections: 1,
    });
  });
});

describe("GET /api/v1/status sem expect", () => {
  test("acessa a rota mas não verifica nada", async () => {
    await fetch(`${baseUrl}/api/v1/status`);
  });
});
