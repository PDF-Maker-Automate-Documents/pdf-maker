import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { api, setToken } from "@/lib/api";
import { AuthField, AuthLayout, AuthSubmit } from "./AuthLayout";
import { useAuthConfig } from "./useAuthConfig";

export function LoginPage() {
  const navigate = useNavigate();
  const authConfig = useAuthConfig();
  const canRegister = authConfig.data?.canRegister ?? authConfig.data?.allowPublicSignup !== false;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = await api.login({ email, password });
      setToken(result.token);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Sign In"
      mobileSuffix="to continue"
      subtitle={
        canRegister ? (
          <>
            Don't have an account?{" "}
            <Link to="/register" className="text-primary hover:underline">
              Register
            </Link>
          </>
        ) : (
          "Sign in with an existing account."
        )
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <AuthField
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          id="password"
          label="Password"
          icon={Lock}
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AuthSubmit pending={pending} pendingLabel="Please wait... Signing In">
          Sign In
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
