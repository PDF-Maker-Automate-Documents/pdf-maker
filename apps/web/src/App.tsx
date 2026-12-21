import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, getToken } from "./lib/api";
import { AppShell } from "./layout/AppShell";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { TemplatesPage } from "./pages/TemplatesPage";
import { NewTemplatePage } from "./pages/NewTemplatePage";
import { HtmlEditorPage } from "./pages/HtmlEditorPage";
import { GdocEditorPage } from "./pages/GdocEditorPage";
import { ApiKeysPage } from "./pages/ApiKeysPage";
import { RunsPage } from "./pages/RunsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { PageSpinner } from "./components/Spinner";

function RequireAuth({ children }: { children: ReactNode }) {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api.me(),
    enabled: Boolean(getToken()),
    retry: false,
  });

  if (!getToken()) return <Navigate to="/login" replace />;
  if (me.isLoading) return <PageSpinner />;
  if (me.isError) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<TemplatesPage />} />
        <Route path="templates/new" element={<NewTemplatePage />} />
        <Route path="api-keys" element={<ApiKeysPage />} />
        <Route path="runs" element={<RunsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route
        path="/templates/:id/html"
        element={
          <RequireAuth>
            <HtmlEditorPage />
          </RequireAuth>
        }
      />
      <Route
        path="/templates/:id/gdoc"
        element={
          <RequireAuth>
            <GdocEditorPage />
          </RequireAuth>
        }
      />
    </Routes>
  );
}
