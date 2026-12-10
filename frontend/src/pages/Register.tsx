
import { useState } from "react";
import type { FormEvent } from "react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  UserRound,
  AtSign,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  UserPlus,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

export default function Register() {
  const navigate = useNavigate();

  const { register, isAuthenticated, loading } = useAuth();

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (submitting || loading) return;

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (!/^[a-z0-9_]{3,30}$/.test(form.username.trim().toLowerCase())) {
      toast.error("Use 3-30 letters, numbers or underscores");
      return;
    }

    if (
      form.password.length < 8 ||
      new TextEncoder().encode(form.password).length > 72
    ) {
      toast.error("Password must be at least 8 characters and at most 72 bytes");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim(),
        password: form.password,
      });

      toast.success("Welcome to ConnectHub!");

      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    {
      key: "name",
      label: "Full Name",
      placeholder: "Enter your full name",
      icon: UserRound,
      type: "text",
      autoComplete: "name",
      maxLength: 60,
    },
    {
      key: "username",
      label: "Username",
      placeholder: "Choose a username",
      icon: AtSign,
      type: "text",
      autoComplete: "username",
      maxLength: 30,
    },
    {
      key: "email",
      label: "Email Address",
      placeholder: "Enter your email",
      icon: Mail,
      type: "email",
      autoComplete: "email",
      maxLength: 254,
    },
    {
      key: "password",
      label: "Password",
      placeholder: "Minimum 8 characters",
      icon: LockKeyhole,
      type: showPassword ? "text" : "password",
      autoComplete: "new-password",
      maxLength: 72,
    },
    {
      key: "confirmPassword",
      label: "Confirm Password",
      placeholder: "Confirm your password",
      icon: LockKeyhole,
      type: showPassword ? "text" : "password",
      autoComplete: "new-password",
      maxLength: 72,
    },
  ] as const;

  return (
    <AuthLayout>
      <div className="bg-white/[0.025] border border-white/10 backdrop-blur-xl rounded-3xl p-6 sm:p-8">
        <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-5">
          <UserPlus className="text-violet-400" />
        </div>

        <h2 className="text-3xl font-bold tracking-tight">
          Join ConnectHub.
        </h2>

        <p className="text-slate-400 text-sm mt-2 mb-6">
          Create your account and start connecting.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={field.key}
                className="block text-sm font-medium mb-2"
              >
                {field.label}
              </label>

              <div className="relative">
                <field.icon
                  size={18}
                  className="absolute left-4 top-4 text-slate-500"
                />

                <input
                  id={field.key}
                  type={field.type}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  maxLength={field.maxLength}
                  className={`auth-input ${
                    field.key === "password" ? "pr-12" : ""
                  }`}
                  value={form[field.key]}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      [field.key]: e.target.value,
                    }))
                  }
                  required
                />

                {field.key === "password" && (
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-4 text-slate-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                )}
              </div>
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting || loading}
            className="auth-button flex items-center justify-center gap-2 mt-2"
          >
            {submitting ? (
              <LoaderCircle size={20} className="animate-spin" />
            ) : (
              <>
                Create Account
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-6">
          Already have an account?{" "}

          <Link
            to="/login"
            className="text-violet-400 font-semibold"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
