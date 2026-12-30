import { Link, Navigate, useLocation } from "react-router-dom";
import Field from "../components/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useForm from "../hooks/useForm.js";
import { isEmail } from "../utils.js";

function validate(v) {
  const e = {};
  if (!isEmail(v.email)) e.email = "Enter a valid email address.";
  if (!v.password) e.password = "Please enter your password.";
  return e;
}

export default function Login() {
  const { user, isAdmin, login } = useAuth();
  const { state } = useLocation();
  const form = useForm({ email: "", password: "" }, validate, login);

  if (user) {
    const home = isAdmin ? "/admin" : "/dashboard";
    const canReturn = state?.from && (isAdmin || !state.from.startsWith("/admin"));
    return <Navigate to={canReturn ? state.from : home} replace />;
  }

  return (
    <section className="section container narrow">
      <h1>Log in</h1>
      <form className="card form" onSubmit={form.submit} noValidate>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          {...form.field("email")}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          {...form.field("password")}
        />
        {form.serverError && (
          <p className="error" role="alert">
            {form.serverError}
          </p>
        )}
        <button className="btn" disabled={form.submitting}>
          {form.submitting ? "Logging in…" : "Log in"}
        </button>
        <p>
          New here?{" "}
          <Link to="/signup" state={state}>
            Create an account
          </Link>
        </p>
      </form>
    </section>
  );
}
