import { CONTACT_EMAIL } from "../constants";

export function SiteFooter() {
  return (
    <footer className="site-footer flex items-center justify-between">
      <span>
        encore<span className="brand-period">.</span>
      </span>
      <span>Make room for a good night.</span>
      <a
        className="site-footer__contact"
        href={`mailto:${CONTACT_EMAIL}`}
        aria-label={`Email ${CONTACT_EMAIL}`}
      >
        Contact us
      </a>
      <span>Encore Events</span>
    </footer>
  );
}
