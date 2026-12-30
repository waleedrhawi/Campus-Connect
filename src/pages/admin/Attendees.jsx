import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  cancelRegistration,
  getAttendees,
  setCheckedIn,
} from "../../api.js";
import { Empty, ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import useAsync from "../../hooks/useAsync.js";
import { formatDate } from "../../utils.js";

export default function Attendees() {
  const { id } = useParams();
  const [{ data, loading, error }, setState] = useAsync(
    () => getAttendees(id),
    [id],
  );
  const [search, setSearch] = useState("");
  const [actionError, setActionError] = useState("");

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;

  const { event, attendees } = data;
  const q = search.trim().toLowerCase();
  const shown = attendees.filter((a) =>
    `${a.fullName} ${a.studentId || ""} ${a.confirmationCode}`
      .toLowerCase()
      .includes(q),
  );
  const setAttendees = (update) =>
    setState((s) => ({
      ...s,
      data: { ...s.data, attendees: update(s.data.attendees) },
    }));

  async function toggle(attendee) {
    setActionError("");
    try {
      const { checkedIn } = await setCheckedIn(
        attendee.id,
        !attendee.checkedIn,
      );
      setAttendees((list) =>
        list.map((a) => (a.id === attendee.id ? { ...a, checkedIn } : a)),
      );
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function remove(attendee) {
    if (!window.confirm(`Remove ${attendee.fullName} from this event?`)) return;
    setActionError("");
    try {
      await cancelRegistration(attendee.id);
      setAttendees((list) => list.filter((a) => a.id !== attendee.id));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <h2>{event.title}</h2>
      <p className="muted">
        {formatDate(event.date)} · {event.time} · {event.venue}
        <br />
        {attendees.length} of {event.capacity} places taken,{" "}
        {attendees.filter((a) => a.checkedIn).length} checked in
      </p>
      {actionError && <ErrorMessage message={actionError} />}

      {attendees.length === 0 ? (
        <Empty>Nobody has registered for this event yet.</Empty>
      ) : (
        <>
          <label className="field filters">
            <span>Find an attendee</span>
            <input
              type="search"
              placeholder="Name, student ID or confirmation code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Attendee</th>
                  <th>Student ID</th>
                  <th>Code</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.fullName}
                      <br />
                      <small className="muted">{a.email}</small>
                    </td>
                    <td>{a.studentId || "–"}</td>
                    <td>
                      <code>{a.confirmationCode}</code>
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className={
                            "btn btn--sm" + (a.checkedIn ? "" : " btn--ghost")
                          }
                          aria-pressed={a.checkedIn}
                          onClick={() => toggle(a)}
                        >
                          {a.checkedIn ? "✓ Checked in" : "Check in"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm btn--danger"
                          onClick={() => remove(a)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && <Empty>No attendee matches.</Empty>}
          </div>
        </>
      )}
      <p>
        <Link to="/admin/events">← Back to events</Link>
      </p>
    </>
  );
}
