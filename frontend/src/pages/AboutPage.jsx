import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <section className="about-page">
      <div className="about-intro">
        <p className="eyebrow">ABOUT US</p>
        <h1>About Encore</h1>
        <p>
          Encore makes it easier to find events worth showing up for. Explore
          upcoming concerts, conferences, sports, and theatre, then book tickets
          and keep your plans together.
        </p>
      </div>
      <div className="about-values">
        <article className="about-card">
          <span>01 / FIND YOUR NEXT NIGHT</span>
          <h2>Discover</h2>
          <p>
            Browse the upcoming lineup and narrow it down by name, venue,
            category, date, or price.
          </p>
        </article>
        <article className="about-card">
          <span>02 / MAKE IT A PLAN</span>
          <h2>Book with confidence</h2>
          <p>
            Choose the number of tickets you need and see the total before
            confirming your booking.
          </p>
        </article>
        <article className="about-card">
          <span>03 / KEEP IT CLOSE</span>
          <h2>Your plans, in one place</h2>
          <p>
            Find your bookings in your account. Event administrators can manage
            listings and available seats.
          </p>
        </article>
      </div>
      <div className="about-how">
        <p className="eyebrow">A SIMPLE WAY TO MAKE A PLAN</p>
        <h2>How Encore works</h2>
        <div className="about-role-grid">
          <article className="about-role">
            <span>FOR ATTENDEES</span>
            <h3>For attendees</h3>
            <ul>
              <li>Search events by name, venue, category, date, and price.</li>
              <li>Choose a ticket quantity and review the total before booking.</li>
              <li>Keep track of bookings and cancel when the event rules allow.</li>
            </ul>
          </article>
          <article className="about-role">
            <span>FOR EVENT ADMINS</span>
            <h3>For event admins</h3>
            <ul>
              <li>Create and update event listings for the community.</li>
              <li>Manage available seats as plans and capacity change.</li>
              <li>Keep the event lineup accurate from the admin panel.</li>
            </ul>
          </article>
        </div>
      </div>
      <div className="about-promise">
        <p className="eyebrow">BUILT AROUND CLEAR BOOKING RULES</p>
        <p>
          Ticket totals use the price shown when a booking is made. Bookings
          respect available seats, and eligible cancellations return seats to
          the event.
        </p>
        <Link to="/contact">Questions? Contact us</Link>
      </div>
    </section>
  );
}
