
import { useState } from "react";
import type { FormEvent } from "react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";

import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const navigate = useNavigate();

  const { login, isAuthenticated, loading } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (submitting || loading) return;

    setSubmitting(true);

    try {
      await login({
        identifier: identifier.trim(),
        password,
      });

      toast.success("Welcome back!");

      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-white/[0.025] border border-white/10 backdrop-blur-xl rounded-3xl p-6 sm:p-9">
        <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-6">
          <LockKeyhole className="text-violet-400" />
        </div>

        <h2 className="text-3xl font-bold tracking-tight">
          Welcome back.
        </h2>

        <p className="text-slate-400 text-sm mt-2 mb-8">
          Sign in to continue to your workspace.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="identifier"
              className="text-sm font-medium block mb-2"
            >
              Email or username
            </label>

            <div className="relative">
              <UserRound
                size={18}
                className="absolute left-4 top-4 text-slate-500"
              />

              <input
                id="identifier"
                className="auth-input"
                placeholder="Enter email or username"
                autoComplete="username"
                maxLength={254}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="text-sm font-medium block mb-2"
            >
              Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-4 top-4 text-slate-500"
              />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="auth-input pr-12"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-4 text-slate-500 hover:text-white"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || loading}
            className="auth-button flex items-center justify-center gap-2"
          >
            {submitting ? (
              <LoaderCircle size={20} className="animate-spin" />
            ) : (
              <>
                Sign In
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-7">
          New to ConnectHub?{" "}

          <Link
            to="/register"
            className="text-violet-400 hover:text-violet-300 font-semibold"
          >
            Create an account
          </Link>
        </p>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mt-6">
        <ShieldCheck size={15} />
        Protected account authentication
      </div>
    </AuthLayout>
  );
}
