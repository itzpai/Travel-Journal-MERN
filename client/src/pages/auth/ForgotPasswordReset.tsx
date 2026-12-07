import { useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  resetPasswordSchema,
  ResetPasswordFormData,
} from "../../validations/schemas";
import api from "../../lib/axios";
import { useState, useEffect } from "react";

export default function ForgotPasswordReset() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = localStorage.getItem("recoveryEmail");
  const resetToken = location.state?.resetToken;

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!email || !resetToken) {
      navigate("/forgot-password");
    }
  }, [email, resetToken, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    try {
      setError(null);
      await api.post("/auth/reset-password", {
        email,
        resetToken,
        newPassword: data.password,
      });
      // You might want to use a toast here
      alert("Password reset successfully! You can now log in.");
      localStorage.removeItem("recoveryEmail");
      navigate("/login");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to reset password. Token may have expired.",
      );
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8">
        <h2 className="text-2xl font-semibold text-ink mb-2">
          Reset Password
        </h2>
        <p className="text-sm text-ink-muted mb-6">
          Almost there! Enter your new password below.
        </p>

        {error && (
          <div className="mb-4 text-sm text-danger bg-danger/5 border border-danger/25 px-3 py-2 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              New Password
            </label>
            <input
              type="password"
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.password ? "border-danger" : "border-hairline"
              }`}
              placeholder="********"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-danger">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.confirmPassword ? "border-danger" : "border-hairline"
              }`}
              placeholder="********"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-danger">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-ink text-paper py-2 rounded-md text-sm font-medium hover:bg-ink/90 transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
