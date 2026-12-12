import { useState } from "react";
import { Link } from "react-router-dom";
import { CONTACT_EMAIL } from "../constants";

function createEmailDraft(formData) {
  const topic = formData.get("topic");
  const params = new URLSearchParams({
    subject: `Encore contact: ${topic}`,
    body: [
      `Name: ${formData.get("name")}`,
      `Email: ${formData.get("email")}`,
      `Topic: ${topic}`,
      "",
      "Message:",
      formData.get("message"),
    ].join("\n"),
  });
  return `mailto:${CONTACT_EMAIL}?${params.toString()}`;
}

export function ContactPage() {
  const [draftHref, setDraftHref] = useState("");

  function prepareEmail(event) {
    event.preventDefault();
    setDraftHref(createEmailDraft(new FormData(event.currentTarget)));
  }

  return (
    <section className="contact-page">
      <div className="contact-intro">
        <p className="eyebrow">WE’RE HERE TO HELP</p>
        <h1>Contact us</h1>
        <p>
          Have a question about an event or booking? Send us a note and we’ll
          help point you in the right direction.
        </p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </div>
      <div className="contact-layout">
        <div className="contact-guidance">
          <article className="contact-card">
            <span>BOOKING SUPPORT</span>
            <h2>Need your booking details?</h2>
            <p>
              Your ticket count, event details, and booking status are available
              on your bookings page.
            </p>
            <Link to="/bookings">View my bookings</Link>
          </article>
          <article className="contact-card">
            <span>EMAIL</span>
            <h2>Write to the Encore team</h2>
            <p>
              The form prepares a message in your default email app. Review it
              and send it there; this demo does not send messages automatically.
            </p>
          </article>
        </div>
        <form
          className="contact-form"
          onSubmit={prepareEmail}
          onChange={() => setDraftHref("")}
        >
          <p className="eyebrow">SEND A MESSAGE</p>
          <label className="field">
            <span>Your name</span>
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label className="field">
            <span>Email address</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label className="field">
            <span>Topic</span>
            <select name="topic" required defaultValue="">
              <option value="" disabled>
                Choose a topic
              </option>
              <option value="Booking question">Booking question</option>
              <option value="Event information">Event information</option>
              <option value="Account help">Account help</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="field">
            <span>Message</span>
            <textarea name="message" rows="5" required maxLength={2000} />
          </label>
          <button className="button button--primary" type="submit">
            Create email draft
          </button>
          {draftHref && (
            <p className="contact-draft" role="status">
              Draft ready. Open it in your email app and send it when you’re
              ready.
              <a href={draftHref}>Open email draft</a>
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
