"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormEvent, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = { name: String(form.get("name") || ""), email: String(form.get("email") || ""), password: String(form.get("password") || "") };
    try {
      const response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Unable to create your account."); return; }
      const result = await signIn("credentials", { redirect: false, email: payload.email, password: payload.password });
      if (result?.error) { router.push("/login"); return; }
      router.push("/dashboard"); router.refresh();
    } catch { setError("Unable to create your account right now."); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8f9fb] px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white"><Sparkles className="h-5 w-5" /></span><span className="text-lg font-semibold">BlogWriter</span></Link>
        <div className="rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Create your workspace</h1><p className="mt-2 text-sm text-zinc-500">Start building better content with more control.</p>
          <form onSubmit={onSubmit} className="mt-7 space-y-5">
            <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" autoComplete="name" placeholder="Your name" required /></div>
            <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></div>
            <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} required /></div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>{loading ? "Creating account…" : <>Create account <ArrowRight /></>}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-zinc-500">Already have an account? <Link href="/login" className="font-medium text-zinc-900 underline underline-offset-4">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}
