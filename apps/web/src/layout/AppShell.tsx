import { useCallback, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, History, KeyRound, LayoutDashboard, LogOut, Settings, SquarePlus } from "lucide-react";
import { Tooltip } from "@/components/Tooltip";
import { api, setToken } from "@/lib/api";
import { useOutsideClick } from "@/lib/useOutsideClick";
import { cn } from "@/lib/utils";
import { TopBar } from "./TopBar";

const navItems = [
  { to: "/templates/new", label: "Create", icon: SquarePlus },
  { to: "/", label: "Templates", icon: LayoutDashboard },
  { to: "/api-keys", label: "API keys", icon: KeyRound },
  { to: "/runs", label: "Runs", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
];

const isMobile = () => window.innerWidth < 768;

function isActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(() => !isMobile());

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <SideRail isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SideRail({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: (open: boolean) => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function go(to: string) {
    if (isMobile()) setIsOpen(false);
    navigate(to);
  }

  return (
    <aside
      className={cn(
        "absolute z-[100] flex h-full w-[65px] flex-col rounded-r-3xl border-r bg-blue-50 shadow transition-all duration-300 sm:min-w-[84px] md:relative",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
      )}
    >
      <div className="my-4 flex items-center justify-center md:hidden">
        <button type="button" aria-label="Close menu" onClick={() => setIsOpen(false)}>
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
      </div>

      <div className="flex h-[60px] items-center justify-center p-2 sm:h-[85px] sm:p-4">
        <img src="/logo.svg" alt="PDF Maker" className="h-full w-full rounded-full drop-shadow-lg" />
      </div>

      <nav className="mt-8 flex flex-1 flex-col items-center">
        {navItems.map((item) => {
          const active = isActive(pathname, item.to);
          return (
            <Tooltip key={item.to} content={item.label} className="mb-6">
              <button
                type="button"
                aria-label={item.label}
                onClick={() => go(item.to)}
                className={cn(
                  "flex aspect-square w-10 items-center justify-center rounded-full transition-all duration-300 hover:opacity-80",
                  active ? "bg-primary font-semibold text-white" : "text-gray-700",
                )}
              >
                <item.icon className="h-5 w-5" />
              </button>
            </Tooltip>
          );
        })}
      </nav>

      <div className="mb-3 flex w-full flex-col items-center justify-center py-2">
        <ProfileMenu />
      </div>
    </aside>
  );
}

function ProfileMenu() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.me(), retry: false });
  const user = me.data?.user;
  const displayName = user?.name || user?.email || "Account";
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  useOutsideClick(ref, useCallback(() => setOpen(false), []), open);

  async function logOut() {
    try {
      await api.logout();
    } finally {
      setToken(null);
      queryClient.clear();
      navigate("/login");
    }
  }

  return (
    <div ref={ref} className="relative">
      <Tooltip content={displayName} side="right">
        <button
          type="button"
          aria-label="Account menu"
          onClick={() => setOpen((prev) => !prev)}
          className="flex rounded-full p-1 hover:opacity-80"
        >
          <span className="flex aspect-square w-8 items-center justify-center overflow-hidden rounded-full border border-gray-400 bg-white text-[11px] font-semibold text-primary">
            {initials || "U"}
          </span>
        </button>
      </Tooltip>
      {open && (
        <div className="absolute bottom-0 left-0 z-50 ml-12 w-[190px] overflow-hidden rounded-lg border bg-white shadow-xl">
          <div className="border-b px-4 py-3">
            <p className="truncate text-xs font-semibold text-gray-800">{user?.name || "User"}</p>
            <p className="truncate text-[11px] text-gray-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logOut}
            className="flex w-full items-center px-4 py-3 text-xs font-medium text-gray-700 hover:bg-gray-100"
          >
            <LogOut className="mr-3 h-4 w-4 text-gray-600" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
