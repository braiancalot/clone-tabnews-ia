import { expect, test, vi } from "vitest";

test("usa um mock e uma variável não usada", () => {
  const unused = 1;
  const mock = vi.fn(() => 200);

  expect(mock()).toBe(200);
});

test("tem um expect que nunca é executado", () => {
  const items = [];

  items.forEach((item) => {
    expect(item).toBe(1);
  });
});
