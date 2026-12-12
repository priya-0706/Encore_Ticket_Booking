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
    </section>
  );
}
