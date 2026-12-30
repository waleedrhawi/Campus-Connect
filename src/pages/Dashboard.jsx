import { useState } from "react";
import { Link } from "react-router-dom";
import { cancelRegistration, getMyRegistrations } from "../api.js";
import Field from "../components/Field.jsx";
import { Empty, ErrorMessage, Loading } from "../components/StateMessage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useAsync from "../hooks/useAsync.js";
import useForm from "../hooks/useForm.js";
import { formatDate } from "../utils.js";

function ProfileForm() {
  const { user, saveProfile } = useAuth();
  const [saved, setSaved] = useState(false);
  const form = useForm(
    { fullName: user.fullName, department: user.department || "" },
    (v) => {
      setSaved(false);
      const e = {};
      if (v.fullName.trim().length < 3)
        e.fullName = "Please enter your full name.";
      if (!v.department.trim()) e.department = "Please enter your department.";
      return e;
    },
    async (values) => {
      await saveProfile(values);
      setSaved(true);
    },
  );

  return (
    <form className="card form" onSubmit={form.submit} noValidate>
      <h3>My profile</h3>
      <ul className="meta">
        <li>✉️ {user.email}</li>
        {user.studentId && <li>🎓 Student ID {user.studentId}</li>}
      </ul>
      <Field label="Full name" autoComplete="name" {...form.field("fullName")} />
      <Field label="Department" {...form.field("department")} />
      {form.serverError && (
        <p className="error" role="alert">
          {form.serverError}
        </p>
      )}
      {saved && (
        <p className="success" role="status">
          Profile saved.
        </p>
      )}
      <button className="btn" disabled={form.submitting}>
        {form.submitting ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function RegistrationCard({ registration: r, onCancel }) {
  return (
    <article className="card event-card">
      <span className={"tag tag--" + r.category.toLowerCase()}>
        {r.category}
      </span>
      <h3>
        <Link to={`/events/${r.eventId}`}>{r.title}</Link>
      </h3>
      <ul className="meta">
        <li>
          📅 {formatDate(r.date)} · {r.time}
        </li>
        <li>📍 {r.venue}</li>
      </ul>
      <p className="code code--sm">{r.confirmationCode}</p>
      {r.checkedIn && <p className="success">✓ Checked in</p>}
      {onCancel && (
        <button
          type="button"
          className="btn btn--sm btn--danger"
          onClick={() => onCancel(r)}
        >
          Cancel registration
        </button>
      )}
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [{ data, loading, error }, setState] = useAsync(getMyRegistrations, []);
  const [actionError, setActionError] = useState("");

  const upcoming = (data || []).filter((r) => !r.isPast);
  const past = (data || []).filter((r) => r.isPast);

  async function cancel(registration) {
    if (!window.confirm(`Give up your place at "${registration.title}"?`))
      return;
    setActionError("");
    try {
      await cancelRegistration(registration.id);
      setState((s) => ({
        ...s,
        data: s.data.filter((r) => r.id !== registration.id),
      }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="section container">
      <h1>Hello, {user.fullName.split(" ")[0]}</h1>
      <p className="lead lead--dark">
        Your registrations and confirmation codes, all in one place.
      </p>

      <div className="details">
        <div>
          <h2>Upcoming</h2>
          {loading && <Loading />}
          {error && <ErrorMessage message={error} />}
          {actionError && <ErrorMessage message={actionError} />}
          {data && upcoming.length === 0 && (
            <Empty>
              You have no upcoming events.{" "}
              <Link to="/events">Browse events</Link>
            </Empty>
          )}
          <div className="grid">
            {upcoming.map((r) => (
              <RegistrationCard key={r.id} registration={r} onCancel={cancel} />
            ))}
          </div>

          {past.length > 0 && (
            <>
              <h2>Past events</h2>
              <div className="grid">
                {past.map((r) => (
                  <RegistrationCard key={r.id} registration={r} />
                ))}
              </div>
            </>
          )}
        </div>
        <aside>
          <ProfileForm />
        </aside>
      </div>
    </section>
  );
}
