"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  BarChart3,
  BookOpenText,
  ChevronRight,
  FilePlus2,
  Files,
  Globe2,
  History,
  Menu,
  PanelLeftClose,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: BarChart3 },
  { name: "Create New Blog", href: "/blogs/new", icon: FilePlus2 },
  { name: "My Blogs", href: "/blogs", icon: Files },
  { name: "Projects / Websites", href: "/websites", icon: Globe2 },
  { name: "Generation History", href: "/history", icon: History },
  { name: "Settings", href: "/settings", icon: Settings },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col bg-[#111318] text-zinc-300">
      <div className="flex h-20 items-center gap-3 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#111318]">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight text-white">BlogWriter</div>
          <div className="text-[11px] text-zinc-500">AI SEO workspace</div>
        </div>
      </div>
      <div className="px-3 pt-5">
        <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">Workspace</div>
        <nav className="space-y-1" aria-label="Main navigation">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
                )}
              >
                <Icon className={cn("h-[18px] w-[18px]", active ? "text-white" : "text-zinc-500 group-hover:text-zinc-300")} />
                <span className="flex-1">{item.name}</span>
                {active && <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="mt-auto p-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-zinc-200">
            <BookOpenText className="h-4 w-4 text-zinc-400" /> Approval-first workflow
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">Review every important stage before your content moves forward.</p>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: session } = useSession();
  const user = session?.user;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/40" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 shadow-2xl">
            <button className="absolute right-3 top-5 z-10 rounded-md p-2 text-zinc-400 hover:bg-white/10 hover:text-white" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-zinc-200/80 bg-white/90 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden items-center gap-2 text-sm text-zinc-500 sm:flex">
              <PanelLeftClose className="h-4 w-4" /> Content workspace
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium text-zinc-800">{user?.name || "Your workspace"}</div>
              <div className="text-xs text-zinc-400">{user?.email || "Sign in to continue"}</div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
              {getInitials(user?.name, user?.email)}
            </div>
            {session && (
              <Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</Button>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-5 py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
