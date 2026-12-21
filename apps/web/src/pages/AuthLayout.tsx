import type { ComponentType, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AuthLayout({
  title,
  mobileSuffix,
  subtitle,
  children,
}: {
  title: string;
  mobileSuffix?: string;
  subtitle: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full">
      <div className="relative isolate hidden min-h-screen w-1/2 flex-col items-center justify-center overflow-hidden bg-primary lg:flex">
        <div className="bg-grid absolute inset-0 -z-10 translate-x-24 translate-y-16 -rotate-[7deg] scale-125" />
        <img src="/logo.svg" alt="PDF Maker" className="absolute left-8 top-8 h-10 w-10 rounded-full ring-2 ring-white/40" />
        <div className="px-24">
          <h1 className="text-4xl font-bold text-white">Turn Your Data Into PDFs</h1>
          <p className="mt-2 text-lg font-medium text-gray-200">
            Design templates once, then generate invoices, contracts and reports from JSON with a single API call.
          </p>
        </div>
        <div className="mt-16 px-24">
          <div className="glass-bg rounded-xl px-8 py-8 text-white">
            <p className="font-semibold">Self-hosted and open source.</p>
            <p className="mt-2 text-sm text-white/90">
              WYSIWYG HTML templates, Google Docs templates, API keys and run history, running on your own infrastructure.
            </p>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-[400px]">
          <div className="mb-4 flex justify-center lg:justify-start">
            <img src="/logo.svg" alt="PDF Maker" className="h-12 w-12" />
          </div>
          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              {title} {mobileSuffix && <span className="lg:hidden">{mobileSuffix}</span>}
            </h1>
            <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function AuthField({
  id,
  label,
  icon: Icon,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-gray-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={cn(
            "w-full rounded-lg border py-2.5 pl-12 pr-2.5 text-sm text-gray-700 shadow-sm focus:border-primary focus:outline-none",
            className,
          )}
          {...props}
        />
        <Icon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      </div>
    </div>
  );
}

export function AuthSubmit({ pending, pendingLabel, children }: { pending: boolean; pendingLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-8 w-full rounded-lg bg-primary p-2.5 font-bold text-white shadow-sm hover:opacity-90 focus:outline-none disabled:opacity-50"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
