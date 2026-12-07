import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import EntryDetail from "./pages/EntryDetail";
import NotFound from "./pages/NotFound";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPasswordEmail from "./pages/auth/ForgotPasswordEmail";
import ForgotPasswordOTP from "./pages/auth/ForgotPasswordOTP";
import ForgotPasswordReset from "./pages/auth/ForgotPasswordReset";

const Editor = lazy(() => import("./pages/Editor"));

function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-[720px]" aria-busy="true">
      <div className="skeleton mb-8 h-5 w-20 rounded" />
      <div className="skeleton mb-8 h-44 w-full rounded-xl" />
      <div className="skeleton mb-6 h-10 w-2/3 rounded" />
      <div className="skeleton mb-10 h-5 w-48 rounded" />
      <div className="skeleton h-48 rounded-lg" />
      <div className="mt-10 flex items-center justify-between gap-4 border-t border-hairline pt-6">
        <div className="skeleton h-3 w-48 rounded" />
        <div className="skeleton h-10 w-24 rounded-md" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              }
            />
            <Route
              path="/create"
              element={
                <ProtectedRoute>
                  <Editor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/entry/:id"
              element={
                <ProtectedRoute>
                  <EntryDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/entry/:id/edit"
              element={
                <ProtectedRoute>
                  <Editor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <GuestRoute>
                  <ForgotPasswordEmail />
                </GuestRoute>
              }
            />
            <Route
              path="/verify-otp"
              element={
                <GuestRoute>
                  <ForgotPasswordOTP />
                </GuestRoute>
              }
            />
            <Route
              path="/reset-password"
              element={
                <GuestRoute>
                  <ForgotPasswordReset />
                </GuestRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
