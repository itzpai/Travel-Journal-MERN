import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../context/AuthContext";
import { loginSchema, LoginFormData } from "../validations/schemas";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data.email, data.password);
      navigate("/", { replace: true });
    } catch (err: any) {
      setError("email", { message: err.message });
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8">
        <h2 className="text-2xl font-semibold text-ink mb-2">
          Welcome back
        </h2>
        <p className="text-sm text-ink-muted mb-6">
          Sign in to manage your travel entries
        </p>

        {errors.email && (
          <div className="mb-4 text-sm text-danger bg-danger/5 border border-danger/25 px-3 py-2 rounded-md">
            {errors.email.message as string}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.email ? "border-danger" : "border-hairline"
              }`}
              placeholder="you@example.com"
              {...register("email")}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              className={`w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent ${
                errors.password ? "border-danger" : "border-hairline"
              }`}
              placeholder="********"
              {...register("password")}
            />
            <div className="flex justify-end mt-1">
              <Link
                to="/forgot-password"
                className="text-xs text-ink-muted hover:text-accent hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-danger">
                {errors.password.message as string}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-ink text-paper py-2 rounded-md text-sm font-medium hover:bg-ink/90 transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-ink-muted mt-6 text-center">
          Don’t have an account?{" "}
          <Link to="/register" className="text-accent hover:text-accent-ink hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
