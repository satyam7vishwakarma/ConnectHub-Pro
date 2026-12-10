
import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";
import { LoaderCircle } from "lucide-react";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

function LoadingScreen() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[#080b14] text-white">

      <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-5">

        <LoaderCircle
          size={32}
          className="animate-spin text-violet-400"
        />

      </div>

      <h2 className="text-xl font-bold">
        ConnectHub Pro
      </h2>

      <p className="text-sm text-slate-500 mt-2">
        Loading your workspace...
      </p>

    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#171b2b",
              color: "#f8fafc",
              border: "1px solid #ffffff15",
              borderRadius: "12px",
            },
          }}
        />

        <Suspense fallback={<LoadingScreen />}>

          <Routes>

            <Route
              path="/"
              element={<Navigate to="/dashboard" replace />}
            />

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/register"
              element={<Register />}
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </Suspense>

      </AuthProvider>
    </BrowserRouter>
  );
}
