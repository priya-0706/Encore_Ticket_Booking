import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { SiteFooter } from "../components/SiteFooter";
import { useAuth } from "../hooks/useAuth";
export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  if (user) return <Navigate to="/events" replace />;
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if (isRegister) await register({ name, email, password });
      else await login({ email, password });
      navigate("/events");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <main className="auth-page flex-1">
        <div className="auth-brand">
          <Link className="brand" to="/login">
            <span className="brand-mark">e</span>
            <span>
              encore<span className="brand-period">.</span>
            </span>
          </Link>
          <span className="auth-brand-note">Find your next favorite night.</span>
        </div>
        <div className="auth-layout">
          <section className="auth-story">
            <span className="eyebrow eyebrow--light">LIVE A LITTLE LOUDER</span>
            <h1>
              Make tonight
              <br />a story.
            </h1>
            <p>
              Discover the moments, music and people you’ll be talking about
              tomorrow.
            </p>
            <div className="story-orbit" aria-hidden="true">
              <span className="orbit-dot orbit-dot--one" />
              <span className="orbit-dot orbit-dot--two" />
              <span className="orbit-ring" />
              <span className="orbit-ticket">✳</span>
            </div>
            <div className="story-caption">
              <span /> GOOD THINGS HAPPEN LIVE
            </div>
          </section>
          <section className="auth-card">
            <p className="eyebrow">
              {isRegister ? "YOUR NEXT CHAPTER" : "WELCOME BACK"}
            </p>
            <h2>{isRegister ? "Create your account" : "Sign in to Encore"}</h2>
            <p className="auth-subtitle">
              {isRegister
                ? "A great night out starts right here."
                : "Your next great night is one step away."}
            </p>
            {error && (
              <div className="alert alert--error" role="alert">
                {error}
              </div>
            )}
            <form onSubmit={submit} className="form-stack">
              {isRegister && (
                <label className="field">
                  <span>Your name</span>
                  <input
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    minLength={1}
                    maxLength={100}
                  />
                </label>
              )}
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={isRegister ? 8 : 1}
                  maxLength={128}
                />
                {isRegister && <small>Use at least 8 characters.</small>}
              </label>
              <button
                className="button button--primary button--wide auth-submit"
                disabled={pending}
              >
                {pending
                  ? "One moment…"
                  : isRegister
                    ? "Create account"
                    : "Sign in"}
                <span aria-hidden="true">→</span>
              </button>
            </form>
            <p className="auth-switch">
              {isRegister ? "Already have an account?" : "New around here?"}{" "}
              <Link to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>
            <p className="auth-terms">
              By continuing, you agree to our Terms of Service and Privacy
              Policy.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
