"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Save, Settings } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type SettingsData = { user: { id: string; name: string; email: string }; configuration: { mongodb: boolean; openRouter: boolean; nextAuth: boolean } };

export function SettingsForm() {
  const { update } = useSession();
  const [data, setData] = useState<SettingsData | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); try { const result = await apiRequest<SettingsData>("/api/settings"); setData(result); setName(result.user.name); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load settings"); } finally { setLoading(false); } }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
  async function save(event: React.FormEvent) { event.preventDefault(); setSaving(true); setError(""); setMessage(""); try { const user = await apiRequest<SettingsData["user"]>("/api/settings", { method: "PATCH", body: JSON.stringify({ name }) }); setData((current) => current ? { ...current, user } : current); await update({ name: user.name }); setMessage("Settings saved."); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save settings"); } finally { setSaving(false); } }
  return <div><PageHeader title="Settings" description="Manage your account and review server integration readiness." /><div className="grid max-w-5xl gap-6 lg:grid-cols-2"><Card><CardHeader className="border-b border-zinc-100"><CardTitle className="flex items-center gap-2 text-lg"><Settings className="h-5 w-5" /> Account</CardTitle></CardHeader><CardContent className="pt-5">{loading ? <p className="text-sm text-zinc-500">Loading account…</p> : <form onSubmit={save} className="space-y-4"><div className="space-y-2"><Label htmlFor="settings-name">Name</Label><Input id="settings-name" value={name} onChange={(event) => setName(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="settings-email">Email</Label><Input id="settings-email" value={data?.user.email || ""} disabled /></div>{message && <p className="text-sm text-emerald-600">{message}</p>}{error && <p className="text-sm text-red-600">{error}</p>}<Button type="submit" disabled={saving}><Save /> Save changes</Button></form>}</CardContent></Card><Card><CardHeader className="border-b border-zinc-100"><CardTitle className="text-lg">Server configuration</CardTitle></CardHeader><CardContent className="space-y-4 pt-5"><p className="text-sm leading-relaxed text-zinc-500">Credentials are read only from server environment variables. Secret values are never shown here.</p>{data && Object.entries(data.configuration).map(([key, configured]) => <div key={key} className="flex items-center justify-between rounded-lg border border-zinc-100 p-3"><span className="text-sm capitalize">{key === "openRouter" ? "OpenRouter" : key === "nextAuth" ? "NextAuth" : "MongoDB"}</span><Badge variant={configured ? "success" : "warning"}>{configured ? <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Configured</span> : "Not configured"}</Badge></div>)}<p className="text-xs leading-relaxed text-zinc-400">AI models can be set with OPENROUTER_MODEL and stage-specific OPENROUTER_MODEL_* overrides. See ENV_SETUP.md.</p></CardContent></Card></div></div>;
}
