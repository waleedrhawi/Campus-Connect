import { Link, Navigate, useLocation } from "react-router-dom";
import Field from "../components/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useForm from "../hooks/useForm.js";
import { isEmail } from "../utils.js";

const empty = {
  fullName: "",
  studentId: "",
  email: "",
  department: "",
  password: "",
};

function validate(v) {
  const e = {};
  if (v.fullName.trim().length < 3) e.fullName = "Please enter your full name.";
  if (!/^\d{6,10}$/.test(v.studentId.trim()))
    e.studentId = "Student ID should be 6–10 digits.";
  if (!isEmail(v.email)) e.email = "Enter a valid email address.";
  if (!v.department.trim()) e.department = "Please enter your department.";
  if (v.password.length < 8)
    e.password = "Password must be at least 8 characters.";
  return e;
}

export default function Signup() {
  const { user, signup } = useAuth();
  const { state } = useLocation();
  const form = useForm(empty, validate, signup);

  if (user) return <Navigate to={state?.from || "/dashboard"} replace />;

  return (
    <section className="section container narrow">
      <h1>Create your account</h1>
      <form className="card form" onSubmit={form.submit} noValidate>
        <Field
          label="Full name"
          autoComplete="name"
          {...form.field("fullName")}
        />
        <Field
          label="Student ID"
          inputMode="numeric"
          autoComplete="off"
          {...form.field("studentId")}
        />
        <Field
          label="University email"
          type="email"
          autoComplete="email"
          {...form.field("email")}
        />
        <Field
          label="Department"
          autoComplete="off"
          {...form.field("department")}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          {...form.field("password")}
        />
        {form.serverError && (
          <p className="error" role="alert">
            {form.serverError}
          </p>
        )}
        <button className="btn" disabled={form.submitting}>
          {form.submitting ? "Creating account…" : "Sign up"}
        </button>
        <p>
          Already have an account?{" "}
          <Link to="/login" state={state}>
            Log in
          </Link>
        </p>
      </form>
    </section>
  );
}
