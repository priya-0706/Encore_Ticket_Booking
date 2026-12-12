import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "../test/server";
import { apiRequest } from "./client";
afterEach(() => {
  localStorage.clear();
});
describe("apiRequest", () => {
  it("sends the stored bearer token and clears auth after a 401", async () => {
    localStorage.setItem("ticket-access-token", "expired-token");
    localStorage.setItem("ticket-user", JSON.stringify({ id: "user-1" }));
    let authorization = null;
    server.use(
      http.get("http://localhost:8000/api/events", ({ request }) => {
        authorization = request.headers.get("Authorization");
        return HttpResponse.json(
          { error: { code: "UNAUTHORIZED", message: "Please sign in again." } },
          { status: 401 },
        );
      }),
    );
    const expired = vi.fn();
    window.addEventListener("ticket-auth-expired", expired);
    await expect(apiRequest("/events")).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Please sign in again.",
    });
    expect(authorization).toBe("Bearer expired-token");
    expect(localStorage.getItem("ticket-access-token")).toBeNull();
    expect(localStorage.getItem("ticket-user")).toBeNull();
    expect(expired).toHaveBeenCalledOnce();
    window.removeEventListener("ticket-auth-expired", expired);
  });
});
