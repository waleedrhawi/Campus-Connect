import { useState } from "react";
import { Link } from "react-router-dom";
import { deleteEvent, getAllEvents } from "../../api.js";
import { Empty, ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import useAsync from "../../hooks/useAsync.js";
import { formatDate } from "../../utils.js";

export default function ManageEvents() {
  const [{ data, loading, error }, setState] = useAsync(getAllEvents, []);
  const [actionError, setActionError] = useState("");

  async function remove(event) {
    const warning = event.registered
      ? ` This also removes its ${event.registered} registration(s).`
      : "";
    if (!window.confirm(`Delete "${event.title}"?${warning}`)) return;
    setActionError("");
    try {
      await deleteEvent(event.id);
      setState((s) => ({
        ...s,
        data: s.data.filter((e) => e.id !== event.id),
      }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <div className="section__head">
        <h2>Events</h2>
        <Link to="/admin/events/new" className="btn btn--sm">
          + New event
        </Link>
      </div>
      {loading && <Loading />}
      {error && <ErrorMessage message={error} />}
      {actionError && <ErrorMessage message={actionError} />}
      {data?.length === 0 && <Empty>There are no events yet.</Empty>}
      {data?.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th className="num">Places taken</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to={`/events/${e.id}`}>{e.title}</Link>
                    <br />
                    <small className="muted">
                      {e.category} · {e.venue}
                    </small>
                  </td>
                  <td>
                    {formatDate(e.date)}
                    <br />
                    <small className="muted">{e.time}</small>
                  </td>
                  <td className="num">
                    {e.registered} / {e.capacity}
                  </td>
                  <td>
                    <div className="actions">
                      <Link
                        to={`/admin/events/${e.id}/attendees`}
                        className="btn btn--sm btn--ghost"
                      >
                        Attendees
                      </Link>
                      <Link
                        to={`/admin/events/${e.id}/edit`}
                        className="btn btn--sm btn--ghost"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => remove(e)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
