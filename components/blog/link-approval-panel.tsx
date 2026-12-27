"use client";

import { useState } from "react";
import { Check, ExternalLink, Link2, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { LinkApproval } from "@/types/blog";

type ApproveInput = { linkId: string; status: "approved" | "rejected"; url?: string; anchorText?: string; title?: string; paragraphId?: string };

function LinkCard({ link, onApprove, loading }: { link: LinkApproval; onApprove: (input: ApproveInput) => void; loading: boolean }) {
  const [url, setUrl] = useState(link.url);
  const [anchor, setAnchor] = useState(link.anchorText);
  return <Card><CardContent className="space-y-3 p-4"><div className="flex items-start justify-between gap-2"><div><div className="flex items-center gap-2 text-sm font-medium">{link.kind === "wikipedia" ? <ExternalLink className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}{link.title}</div><p className="mt-1 break-all text-xs text-zinc-400">{link.url}</p></div><Badge variant={link.status === "approved" ? "success" : link.status === "rejected" ? "destructive" : "warning"}>{link.status}</Badge></div>{link.reason && <p className="text-xs leading-relaxed text-zinc-500">{link.reason}</p>}<div className="grid gap-2 sm:grid-cols-2"><Input value={anchor} onChange={(event) => setAnchor(event.target.value)} aria-label="Anchor text" placeholder="Anchor text" /><Input value={url} onChange={(event) => setUrl(event.target.value)} aria-label="Destination URL" placeholder="Verified destination URL" /></div><div className="flex gap-2"><Button size="sm" onClick={() => onApprove({ linkId: link.id, status: "approved", url, anchorText: anchor, title: link.title, paragraphId: link.paragraphId })} disabled={loading}><Check /> Accept & insert</Button><Button size="sm" variant="outline" onClick={() => onApprove({ linkId: link.id, status: "rejected", url, anchorText: anchor })} disabled={loading}><X /> Reject</Button></div></CardContent></Card>;
}

export function LinkApprovalPanel({ internalLinks, externalLinks, onSuggest, onApprove, loading }: { internalLinks: LinkApproval[]; externalLinks: LinkApproval[]; onSuggest: () => void; onApprove: (input: ApproveInput) => void; loading: boolean }) {
  const links = [...internalLinks, ...externalLinks];
  return <div className="space-y-4"><div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">Link approvals</h2><p className="mt-1 text-sm text-zinc-500">Exactly two internal links and one Wikipedia link are required.</p></div><Button variant="outline" size="sm" onClick={onSuggest} disabled={loading}><RefreshCw /> {links.length ? "Regenerate" : "Suggest links"}</Button></div>{links.length ? <div className="space-y-3">{links.map((link) => <LinkCard key={link.id} link={link} onApprove={onApprove} loading={loading} />)}</div> : <Card><CardContent className="p-6 text-sm text-zinc-500">Generate verified suggestions from your website analysis and Wikipedia.</CardContent></Card>}</div>;
}
