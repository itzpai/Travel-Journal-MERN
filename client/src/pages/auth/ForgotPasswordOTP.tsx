import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { otpSchema, OTPFormData } from "../../validations/schemas";
import api from "../../lib/axios";
import { useState, useEffect } from "react";

export default function ForgotPasswordOTP() {
  const navigate = useNavigate();
  const email = localStorage.getItem("recoveryEmail");

  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate("/forgot-password");
    }
  }, [email, navigate]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OTPFormData>({
    resolver: zodResolver(otpSchema),
  });

  const onSubmit = async (data: OTPFormData) => {
    try {
      setError(null);
      const response = await api.post("/auth/verify-otp", {
        email,
        otp: data.otp,
      });
      const { resetToken } = response.data.data;
      navigate("/reset-password", { state: { resetToken } });
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Invalid or expired OTP.",
      );
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    try {
      setError(null);
      await api.post("/auth/forgot-password", { email });
      setResendCooldown(60);
      setCanResend(false);
      // You might want to use a toast here
      alert("A new OTP has been sent to your email.");
    } catch (err: any) {
      setError("Failed to resend OTP. Please try again.");
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8">
        <h2 className="text-2xl font-semibold text-ink mb-2">
          Verify OTP
        </h2>
        <p className="text-sm text-ink-muted mb-6">
          We've sent a 6-digit code to{" "}
          <span className="font-medium text-ink">{email}</span>.
        </p>

        {error && (
          <div className="mb-4 text-sm text-danger bg-danger/5 border border-danger/25 px-3 py-2 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Enter OTP
            </label>
            <input
              type="text"
              maxLength={6}
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-center tracking-widest font-bold text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.otp ? "border-danger" : "border-hairline"
              }`}
              placeholder="000000"
              {...register("otp")}
            />
            {errors.otp && (
              <p className="mt-1 text-xs text-danger text-center">
                {errors.otp.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-ink text-paper py-2 rounded-md text-sm font-medium hover:bg-ink/90 transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isSubmitting ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-ink-muted">
            Didn't receive the code?{" "}
            {canResend ? (
              <button
                onClick={handleResend}
                className="text-accent font-medium hover:text-accent-ink hover:underline"
              >
                Resend OTP
              </button>
            ) : (
              <span className="text-ink-faint">Resend in {resendCooldown}s</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
