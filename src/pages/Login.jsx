import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { validateAuth } from "../utils/validation";

export default function Login() {
  const [values, setValues] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetNote, setResetNote] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e) => {
    e.preventDefault();
    const next = validateAuth(values);
    if (Object.keys(next).length) return setErrors(next);
    setErrors({});
    setSubmitting(true);
    try {
      const user = await signIn(values);
      navigate(location.state?.from || (user.role === "seller" ? "/dashboard" : "/"));
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue buying and selling on campus.">
      <form onSubmit={submit} className="space-y-4">
        {errors.form && <p className="form-error-box">{errors.form}</p>}
        <Field label="University email" error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => setValues({ ...values, email: e.target.value })}
            placeholder="you@campus.edu"
          />
        </Field>
        <Field label="Password" error={errors.password}>
          <div className="relative">
            <input
              className="pr-11"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={values.password}
              onChange={(e) => setValues({ ...values, password: e.target.value })}
              placeholder="Your password"
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-600">
            <input
              type="checkbox"
              checked={values.remember}
              onChange={(e) => setValues({ ...values, remember: e.target.checked })}
            />
            <span>Remember me</span>
          </label>
          <button
            type="button"
            onClick={() => setResetNote((prev) => !prev)}
            className="font-semibold text-blue-700 hover:underline"
          >
            Forgot password?
          </button>
        </div>
        {resetNote && (
          <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
            Password reset emails require an email delivery service (SMTP). Contact your campus
            administrator to reset an account password.
          </p>
        )}
        <button disabled={submitting} className="btn btn-primary w-full py-3" type="submit">
          {submitting ? "Signing in…" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New to CampusShelf?{" "}
        <Link to="/register" className="font-semibold text-blue-700">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link
          to="/"
          className="mb-7 flex items-center justify-center gap-2 font-bold text-slate-950"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-[#0b1f3a] text-white">
            <BookOpen size={21} />
          </span>
          <span className="text-xl">
            Campus<span className="text-blue-600">Shelf</span>
          </span>
        </Link>
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-slate-950">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}

export function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small>{error}</small>}
    </label>
  );
}
