import { Fragment } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BookOpen, ChevronRight, Github, Menu, SquarePlus } from "lucide-react";
import { Tooltip } from "@/components/Tooltip";
import { cn } from "@/lib/utils";

type Crumb = { to: string; label: string };

const crumbsByPath: Record<string, Crumb[]> = {
  "/": [{ to: "/", label: "Templates" }],
  "/templates/new": [
    { to: "/", label: "Templates" },
    { to: "/templates/new", label: "New template" },
  ],
  "/api-keys": [{ to: "/api-keys", label: "API keys" }],
  "/runs": [{ to: "/runs", label: "Runs" }],
  "/settings": [{ to: "/settings", label: "Settings" }],
};

const DEFAULT_DOCS_URL =
  "https://github.com/PDF-Maker-Automate-Documents/pdf-maker-opensource/tree/main/docs";
const DEFAULT_GITHUB_URL = "https://github.com/PDF-Maker-Automate-Documents/pdf-maker-opensource";

const externalLinks = [
  { href: import.meta.env.VITE_DOCS_URL || DEFAULT_DOCS_URL, label: "Help & Docs", icon: BookOpen },
  { href: import.meta.env.VITE_GITHUB_URL || DEFAULT_GITHUB_URL, label: "GitHub", icon: Github },
];

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { pathname } = useLocation();
  const crumbs = crumbsByPath[pathname] ?? [];

  return (
    <header className="flex h-[68px] shrink-0 items-center justify-between border-b px-4">
      <button type="button" aria-label="Open menu" onClick={onMenuClick} className="md:hidden">
        <Menu className="h-7 w-7 text-gray-700" />
      </button>

      <nav className="hidden items-center sm:flex">
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.to}>
            <NavLink
              to={crumb.to}
              end
              className={cn(
                "flex items-center rounded px-3 py-1 text-xs",
                index === crumbs.length - 1
                  ? "bg-gray-100 font-semibold text-primary"
                  : "text-gray-700 hover:bg-blue-50 hover:text-primary",
              )}
            >
              {crumb.label}
            </NavLink>
            {index < crumbs.length - 1 && <ChevronRight className="mx-1 h-4 w-4 text-gray-600" />}
          </Fragment>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1">
        {externalLinks.map((link) => (
          <Tooltip key={link.label} content={link.label} side="bottom">
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              aria-label={link.label}
              className="flex aspect-square h-12 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-blue-50 hover:text-primary"
            >
              <link.icon className="h-5 w-5" />
            </a>
          </Tooltip>
        ))}
        <Tooltip content="New template" side="bottom">
          <NavLink
            to="/templates/new"
            aria-label="New template"
            className="mx-2 flex aspect-square h-12 items-center justify-center rounded-full bg-blue-200 text-primary hover:opacity-90"
          >
            <SquarePlus className="h-5 w-5" />
          </NavLink>
        </Tooltip>
      </div>
    </header>
  );
}
