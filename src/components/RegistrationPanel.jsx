import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { registerForEvent } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { spotsLeft } from "../utils.js";

export default function RegistrationPanel({ event, onRegistered }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function register() {
    setSubmitting(true);
    setError("");
    try {
      onRegistered(await registerForEvent(event.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (user && event.myRegistration) {
    return (
      <div className="card confirmation" role="status">
        <h3>You're registered! 🎉</h3>
        <p>
          Thanks, {user.fullName.split(" ")[0]}. We've saved your place for{" "}
          <strong>{event.title}</strong>.
        </p>
        <p className="code">{event.myRegistration.confirmationCode}</p>
        <p className="muted">
          Keep this confirmation code, you may be asked for it at the entrance.
          You can find it again in your <Link to="/dashboard">dashboard</Link>.
        </p>
      </div>
    );
  }

  if (event.isPast || spotsLeft(event) === 0) {
    return (
      <div className="card">
        <h3>Registration closed</h3>
        <p className="muted">
          {event.isPast
            ? "This event has already taken place."
            : "This event is fully booked."}
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="card form">
        <h3>Register for this event</h3>
        <p>Log in or create a free account to save your place.</p>
        <Link to="/login" state={{ from: pathname }} className="btn center">
          Log in
        </Link>
        <Link
          to="/signup"
          state={{ from: pathname }}
          className="btn btn--ghost center"
        >
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="card form">
      <h3>Register for this event</h3>
      <p>
        You are registering as <strong>{user.fullName}</strong> ({user.email}).
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" onClick={register} disabled={submitting}>
        {submitting ? "Submitting…" : "Confirm registration"}
      </button>
    </div>
  );
}
