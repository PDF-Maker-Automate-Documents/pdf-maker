import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { FileText, KeyRound, History, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, setToken } from "@/lib/api";

const links = [
  { to: "/", label: "Templates", icon: FileText },
  { to: "/api-keys", label: "API keys", icon: KeyRound },
  { to: "/runs", label: "Runs", icon: History },
];

export function AppShell() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 flex-col border-r bg-slate-50 p-4">
        <div className="mb-6 text-lg font-semibold">PDF Maker</div>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? "bg-white font-medium shadow-sm" : "text-muted-foreground hover:bg-white"}`
              }
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <Button
          variant="ghost"
          className="justify-start"
          onClick={async () => {
            await api.logout();
            setToken(null);
            navigate("/login");
          }}
        >
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}
