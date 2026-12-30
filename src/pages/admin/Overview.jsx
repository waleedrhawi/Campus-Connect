import { Link } from "react-router-dom";
import { getStats } from "../../api.js";
import { Empty, ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import useAsync from "../../hooks/useAsync.js";
import { formatTimestamp } from "../../utils.js";

export default function Overview() {
  const [{ data, loading, error }] = useAsync(getStats, []);
  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;

  const { totals, byCategory, recent } = data;
  const tiles = [
    ["Upcoming events", totals.upcomingEvents, "/admin/events"],
    ["Registrations", totals.registrations, "/admin/events"],
    ["Students", totals.students, "/admin/users"],
    ["Unread messages", totals.unreadMessages, "/admin/messages"],
  ];

  return (
    <>
      <div className="info-grid">
        {tiles.map(([label, value, to]) => (
          <Link className="card stat" to={to} key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>

      <h2>Registrations by category</h2>
      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Category</th>
              <th className="num">Events</th>
              <th className="num">Registrations</th>
            </tr>
          </thead>
          <tbody>
            {byCategory.map((c) => (
              <tr key={c.category}>
                <td>{c.category}</td>
                <td className="num">{c.events}</td>
                <td className="num">{c.registrations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Latest registrations</h2>
      {recent.length === 0 ? (
        <Empty>Nobody has registered yet.</Empty>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Event</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>{r.fullName}</td>
                  <td>
                    <Link to={`/admin/events/${r.eventId}/attendees`}>
                      {r.title}
                    </Link>
                  </td>
                  <td>{formatTimestamp(r.registeredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
