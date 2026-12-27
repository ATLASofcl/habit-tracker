import { Hono } from "hono";
import { db } from "./db.ts";

export const app = new Hono()
  .basePath("/api")
  .get("/health", (c) => c.json({ status: "ok" }))
  .get("/health/database", async (c) => {
    try {
      await db.$queryRaw`SELECT 1`;
      return c.json({ status: "ok" });
    } catch (error) {
      console.error("Database check failed:", error);
      return c.json({ status: "unavailable" }, 503);
    }
  });
