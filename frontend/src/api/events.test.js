import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./client", () => ({ apiRequest: vi.fn() }));

import { apiRequest } from "./client";
import { getEvents } from "./events";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getEvents", () => {
  it("uses the upcoming events endpoint when no search filters are set", () => {
    getEvents({ page: 1, page_size: 9 });

    expect(apiRequest).toHaveBeenCalledWith("/events?page=1&page_size=9");
  });

  it("uses the search endpoint for price filters", () => {
    getEvents({ price_min: "80", price_max: "500", page: 1, page_size: 9 });

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/search?price_min=80&price_max=500&page=1&page_size=9",
    );
  });

  it("uses the search endpoint for text and category filters", () => {
    getEvents({ q: "jazz", category: "concert", page: 1, page_size: 9 });

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/search?q=jazz&category=concert&page=1&page_size=9",
    );
  });
});
