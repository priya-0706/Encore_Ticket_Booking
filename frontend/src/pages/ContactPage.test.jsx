import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ContactPage } from "./ContactPage";

describe("ContactPage", () => {
  it("prepares a message in the user's email client", () => {
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Avery" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "avery@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Topic"), {
      target: { value: "Booking question" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "I have a question about my booking." },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create email draft" }));

    const draftLink = screen.getByRole("link", { name: "Open email draft" });
    const [recipient, query] = draftLink.getAttribute("href").split("?");
    const email = new URLSearchParams(query);
    expect(recipient).toBe("mailto:contactus@encore.com");
    expect(email.get("subject")).toBe("Encore contact: Booking question");
    expect(email.get("body")).toContain("Name: Avery");
    expect(email.get("body")).toContain("Email: avery@example.com");
    expect(email.get("body")).toContain(
      "I have a question about my booking.",
    );
  });
});
