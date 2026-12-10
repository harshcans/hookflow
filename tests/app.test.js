import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("GET /health", () => {
  it("returns the API health status", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "hookflow-api" });
  });
});
