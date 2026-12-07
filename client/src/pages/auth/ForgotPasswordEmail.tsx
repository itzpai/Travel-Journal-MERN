import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  forgotPasswordSchema,
  ForgotPasswordFormData,
} from "../../validations/schemas";
import api from "../../lib/axios";
import { useState } from "react";

export default function ForgotPasswordEmail() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      setError(null);
      await api.post("/auth/forgot-password", { email: data.email });
      localStorage.setItem("recoveryEmail", data.email);
      navigate("/verify-otp");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8">
        <h2 className="text-2xl font-semibold text-ink mb-2">
          Forgot Password
        </h2>
        <p className="text-sm text-ink-muted mb-6">
          Enter your email address and we'll send you a 6-digit OTP to reset
          your password.
        </p>

        {error && (
          <div className="mb-4 text-sm text-danger bg-danger/5 border border-danger/25 px-3 py-2 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Email
            </label>
            <input
              type="email"
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.email ? "border-danger" : "border-hairline"
              }`}
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-ink text-paper py-2 rounded-md text-sm font-medium hover:bg-ink/90 transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isSubmitting ? "Sending OTP..." : "Send OTP"}
          </button>
        </form>

        <p className="text-sm text-ink-muted mt-6 text-center">
          Remember your password?{" "}
          <Link to="/login" className="text-accent hover:text-accent-ink hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
