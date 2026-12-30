import { useState } from "react";
import { deleteMessage, getMessages, setMessageRead } from "../../api.js";
import { Empty, ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import useAsync from "../../hooks/useAsync.js";
import { formatTimestamp } from "../../utils.js";

export default function Messages() {
  const [{ data, loading, error }, setState] = useAsync(getMessages, []);
  const [actionError, setActionError] = useState("");

  async function toggleRead(message) {
    setActionError("");
    try {
      const { isRead } = await setMessageRead(message.id, !message.isRead);
      setState((s) => ({
        ...s,
        data: s.data.map((m) => (m.id === message.id ? { ...m, isRead } : m)),
      }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function remove(message) {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return;
    setActionError("");
    try {
      await deleteMessage(message.id);
      setState((s) => ({
        ...s,
        data: s.data.filter((m) => m.id !== message.id),
      }));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <>
      <h2>Messages</h2>
      {loading && <Loading />}
      {error && <ErrorMessage message={error} />}
      {actionError && <ErrorMessage message={actionError} />}
      {data?.length === 0 && <Empty>The inbox is empty.</Empty>}
      <div className="stack">
        {data?.map((m) => (
          <article
            className={"card message" + (m.isRead ? "" : " message--unread")}
            key={m.id}
          >
            <h3>{m.subject || "(no subject)"}</h3>
            <small className="muted">
              {m.name} · <a href={`mailto:${m.email}`}>{m.email}</a> ·{" "}
              {formatTimestamp(m.createdAt)}
            </small>
            <p className="message__body">{m.message}</p>
            <div className="actions">
              <button
                type="button"
                className="btn btn--sm btn--ghost"
                onClick={() => toggleRead(m)}
              >
                {m.isRead ? "Mark as unread" : "Mark as read"}
              </button>
              <button
                type="button"
                className="btn btn--sm btn--danger"
                onClick={() => remove(m)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
