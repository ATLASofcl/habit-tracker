import { expect, test, vi } from "vitest";
import { app } from "./app.ts";
import { db } from "./db.ts";

test("the health check answers", async () => {
  const response = await app.request("/api/health");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("the database check reports when the database can't be reached", async () => {
  vi.spyOn(db, "$queryRaw").mockRejectedValue(new Error("no connection"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});

  const response = await app.request("/api/health/database");

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "unavailable" });
  expect(log).toHaveBeenCalled();
});
