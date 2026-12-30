import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { validateAuth } from "../utils/validation";
import { AuthShell, Field } from "./Login";

export default function Register() {
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = validateAuth(values, true);
    if (Object.keys(next).length) return setErrors(next);
    setErrors({});
    setSubmitting(true);
    try {
      await signUp(values);
      navigate("/");
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Join your campus marketplace"
      subtitle="Create a free account and start saving on textbooks."
    >
      <form onSubmit={submit} className="space-y-4">
        {errors.form && <p className="form-error-box">{errors.form}</p>}
        <Field label="Full name" error={errors.name}>
          <input
            autoComplete="name"
            value={values.name}
            onChange={set("name")}
            placeholder="Maya Chen"
          />
        </Field>
        <Field label="University email" error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={set("email")}
            placeholder="you@campus.edu"
          />
        </Field>
        <Field label="Password" error={errors.password}>
          <input
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={set("password")}
            placeholder="At least 6 characters"
          />
        </Field>
        <Field label="Confirm password" error={errors.confirmPassword}>
          <input
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={set("confirmPassword")}
            placeholder="Repeat your password"
          />
        </Field>
        <button disabled={submitting} className="btn btn-primary w-full py-3" type="submit">
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-blue-700">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
