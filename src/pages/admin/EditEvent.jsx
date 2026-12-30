import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createEvent,
  getCategories,
  getEvent,
  updateEvent,
} from "../../api.js";
import Field from "../../components/Field.jsx";
import { ErrorMessage, Loading } from "../../components/StateMessage.jsx";
import useAsync from "../../hooks/useAsync.js";
import useForm from "../../hooks/useForm.js";

const empty = {
  title: "",
  category: "",
  date: "",
  time: "",
  venue: "",
  description: "",
  capacity: "",
  schedule: [],
};

function validate(v) {
  const e = {};
  if (v.title.trim().length < 3) e.title = "Please enter a title.";
  if (!v.category) e.category = "Please choose a category.";
  if (!v.date) e.date = "Please choose a date.";
  if (!v.time) e.time = "Please choose a time.";
  if (v.venue.trim().length < 2) e.venue = "Please enter a venue.";
  if (v.description.trim().length < 10)
    e.description = "Description should be at least 10 characters.";
  if (!Number.isInteger(Number(v.capacity)) || Number(v.capacity) < 1)
    e.capacity = "Capacity must be a whole number above 0.";
  if (v.schedule.some((s) => !s.time || !s.item.trim()))
    e.schedule = "Every schedule row needs a time and a description.";
  return e;
}

function ScheduleEditor({ value, onChange, error }) {
  const edit = (index, changes) =>
    onChange(value.map((s, i) => (i === index ? { ...s, ...changes } : s)));

  return (
    <fieldset className="schedule-editor">
      <legend>Schedule (optional)</legend>
      {value.map((s, i) => (
        <div className="schedule-editor__row field" key={i}>
          <input
            type="time"
            aria-label={`Time of schedule item ${i + 1}`}
            value={s.time}
            onChange={(e) => edit(i, { time: e.target.value })}
          />
          <input
            aria-label={`Description of schedule item ${i + 1}`}
            value={s.item}
            onChange={(e) => edit(i, { item: e.target.value })}
          />
          <button
            type="button"
            className="btn btn--sm btn--danger"
            aria-label={`Remove schedule item ${i + 1}`}
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      {error && <small className="error">{error}</small>}
      <button
        type="button"
        className="btn btn--sm btn--ghost"
        onClick={() => onChange([...value, { time: "", item: "" }])}
      >
        + Add item
      </button>
    </fieldset>
  );
}

function EventForm({ initial, categories, onSave }) {
  const form = useForm(initial, validate, (v) =>
    onSave({ ...v, capacity: Number(v.capacity) }),
  );
  const schedule = form.field("schedule");

  return (
    <form className="card form" onSubmit={form.submit} noValidate>
      <Field label="Title" {...form.field("title")} />
      <div className="form__row">
        <Field label="Category" as="select" {...form.field("category")}>
          <option value="">Choose…</option>
          {categories.map((c) => (
            <option key={c.id}>{c.name}</option>
          ))}
        </Field>
        <Field
          label="Capacity"
          type="number"
          min="1"
          {...form.field("capacity")}
        />
      </div>
      <div className="form__row">
        <Field label="Date" type="date" {...form.field("date")} />
        <Field label="Start time" type="time" {...form.field("time")} />
      </div>
      <Field label="Venue" {...form.field("venue")} />
      <Field
        label="Description"
        as="textarea"
        rows="4"
        {...form.field("description")}
      />
      <ScheduleEditor
        value={schedule.value}
        error={schedule.error}
        onChange={(value) => form.setValues((v) => ({ ...v, schedule: value }))}
      />
      {form.serverError && (
        <p className="error" role="alert">
          {form.serverError}
        </p>
      )}
      <button className="btn" disabled={form.submitting}>
        {form.submitting ? "Saving…" : "Save event"}
      </button>
    </form>
  );
}

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [{ data, loading, error }] = useAsync(
    () => Promise.all([getCategories(), id ? getEvent(id) : empty]),
    [id],
  );

  async function save(values) {
    await (id ? updateEvent(id, values) : createEvent(values));
    navigate("/admin/events");
  }

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;

  const [categories, event] = data;
  const initial = Object.fromEntries(
    Object.keys(empty).map((key) => [key, event[key]]),
  );

  return (
    <div className="narrow">
      <h2>{id ? "Edit event" : "New event"}</h2>
      <EventForm initial={initial} categories={categories} onSave={save} />
      <p>
        <Link to="/admin/events">← Back to events</Link>
      </p>
    </div>
  );
}
