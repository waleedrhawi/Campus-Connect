import { useState } from "react";
import { deleteUser, getUsers, setUserRole } from "../../api.js";
import { ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import useAsync from "../../hooks/useAsync.js";

export default function ManageUsers() {
  const { user: me } = useAuth();
  const [{ data, loading, error }, setState] = useAsync(getUsers, []);
  const [actionError, setActionError] = useState("");

  async function changeRole(user, role) {
    if (
      role === "admin" &&
      !window.confirm(`Give ${user.fullName} full admin access?`)
    )
      return;
    setActionError("");
    try {
      const updated = await setUserRole(user.id, role);
      setState((s) => ({
        ...s,
        data: s.data.map((u) =>
          u.id === user.id ? { ...u, role: updated.role } : u,
        ),
      }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function remove(user) {
    if (
      !window.confirm(
        `Delete ${user.fullName}'s account and all their registrations?`,
      )
    )
      return;
    setActionError("");
    try {
      await deleteUser(user.id);
      setState((s) => ({ ...s, data: s.data.filter((u) => u.id !== user.id) }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <h2>Users</h2>
      {loading && <Loading />}
      {error && <ErrorMessage message={error} />}
      {actionError && <ErrorMessage message={actionError} />}
      {data && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Student ID</th>
                <th>Department</th>
                <th className="num">Registrations</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.fullName}
                    {u.id === me.id && " (you)"}
                    <br />
                    <small className="muted">{u.email}</small>
                  </td>
                  <td>{u.studentId || "–"}</td>
                  <td>{u.department || "–"}</td>
                  <td className="num">{u.registrations}</td>
                  <td className="field">
                    <select
                      aria-label={`Role of ${u.fullName}`}
                      value={u.role}
                      disabled={u.id === me.id}
                      onChange={(e) => changeRole(u, e.target.value)}
                    >
                      <option value="student">Student</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {u.id !== me.id && (
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => remove(u)}
                      >
                        Delete
                      </button>
                    )}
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
