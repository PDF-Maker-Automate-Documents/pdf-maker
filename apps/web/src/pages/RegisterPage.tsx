import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";
import { api, setToken } from "@/lib/api";
import { PageSpinner } from "@/components/Spinner";
import { AuthField, AuthLayout, AuthSubmit } from "./AuthLayout";
import { useAuthConfig } from "./useAuthConfig";

export function RegisterPage() {
  const navigate = useNavigate();
  const authConfig = useAuthConfig();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = await api.register({ name, email, password });
      setToken(result.token);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setPending(false);
    }
  }

  if (authConfig.isLoading) return <PageSpinner />;
  if (authConfig.data && !(authConfig.data.canRegister ?? authConfig.data.allowPublicSignup)) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AuthLayout
      title="Create Account"
      mobileSuffix="to get started"
      subtitle={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-primary hover:underline">
            Sign In
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <AuthField
          id="name"
          label="Name"
          icon={User}
          placeholder="Enter your name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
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
          placeholder="Create a password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AuthSubmit pending={pending} pendingLabel="Please wait... Creating account">
          Create Account
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
