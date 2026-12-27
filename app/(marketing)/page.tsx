import Link from "next/link";
import { ArrowRight, Check, FileText, Globe2, Link2, PenLine, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  { number: "01", title: "Tell us about your blog", description: "Add your topic, keywords, website, and exact SEO requirements." },
  { number: "02", title: "Review the strategy", description: "Analyze your website, refine the outline, and approve each stage." },
  { number: "03", title: "Create with control", description: "Edit the article, links, metadata, and final validation report." },
];

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white"><Sparkles className="h-5 w-5" /></span>
          <span className="text-lg font-semibold tracking-tight">BlogWriter</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-zinc-500 md:flex">
          <a href="#workflow" className="transition hover:text-zinc-900">Workflow</a>
          <a href="#features" className="transition hover:text-zinc-900">Features</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" asChild><Link href="/login">Sign in</Link></Button>
          <Button asChild><Link href="/register">Get started <ArrowRight /></Link></Button>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> A more deliberate way to write with AI
              </div>
              <h1 className="max-w-2xl text-4xl font-semibold leading-[1.1] tracking-[-0.04em] text-zinc-950 sm:text-5xl lg:text-6xl">
                Great SEO content starts with <span className="text-zinc-400">your judgment.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-500">
                Generate a complete, SEO-optimized blog through a transparent workflow. Shape the outline, approve the links, and refine every detail.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" asChild><Link href="/register">Start creating <ArrowRight /></Link></Button>
                <Button size="lg" variant="outline" asChild><Link href="#workflow">See how it works</Link></Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500">
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Approval-based stages</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Exact keyword tracking</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-600" /> Resume anytime</span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-lg">
              <div className="absolute -inset-5 rounded-[28px] bg-zinc-100" />
              <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_20px_60px_-25px_rgba(0,0,0,0.2)]">
                <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium"><FileText className="h-4 w-4 text-zinc-400" /> Blog workspace</div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">Awaiting approval</span>
                </div>
                <div className="space-y-5 p-5">
                  <div>
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">Article outline</div>
                    <div className="space-y-2">
                      {["A clear point of view", "Practical steps", "What to consider next"].map((item, index) => (
                        <div key={item} className="flex items-center gap-3 rounded-lg border border-zinc-100 bg-zinc-50/70 px-3 py-3">
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-white text-[10px] font-semibold text-zinc-400 shadow-sm">{index + 1}</span>
                          <span className="text-sm text-zinc-700">{item}</span>
                          <PenLine className="ml-auto h-3.5 w-3.5 text-zinc-300" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-zinc-700"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Built-in SEO validation</div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      {[["1,150", "words"], ["7–8", "H2 sections"], ["3", "approved links"]].map(([value, label]) => (
                        <div key={label} className="rounded-lg bg-zinc-50 px-2 py-3"><div className="text-sm font-semibold text-zinc-800">{value}</div><div className="mt-1 text-[10px] text-zinc-400">{label}</div></div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="workflow" className="border-y border-zinc-200 bg-[#f8f9fb] px-6 py-20 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-xl"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">The workflow</div><h2 className="mt-3 text-3xl font-semibold tracking-tight">You stay in control at every step.</h2></div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step) => <div key={step.number} className="rounded-xl border border-zinc-200 bg-white p-6"><div className="text-xs font-semibold text-zinc-400">{step.number}</div><h3 className="mt-5 text-lg font-semibold">{step.title}</h3><p className="mt-2 text-sm leading-relaxed text-zinc-500">{step.description}</p></div>)}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div><h2 className="text-3xl font-semibold tracking-tight">From brief to publication-ready.</h2><p className="mt-4 max-w-md text-zinc-500">BlogWriter combines AI generation with the structure and checks a content team actually needs.</p></div>
            <div className="grid gap-5 sm:grid-cols-2">
              {[{ icon: Globe2, title: "Website-aware", text: "Use your existing pages and business context to make recommendations relevant." }, { icon: Link2, title: "Intentional linking", text: "Approve internal and external links before they become part of the article." }, { icon: PenLine, title: "A real editor", text: "Fine-tune the final piece with a rich-text editor and live SEO panel." }, { icon: ShieldCheck, title: "Validation first", text: "See exactly what passed, what needs attention, and how to fix it." }].map((feature) => <div key={feature.title} className="rounded-xl border border-zinc-200 p-5"><feature.icon className="h-5 w-5 text-zinc-400" /><h3 className="mt-4 font-semibold">{feature.title}</h3><p className="mt-2 text-sm leading-relaxed text-zinc-500">{feature.text}</p></div>)}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-zinc-200 px-6 py-8 lg:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between text-xs text-zinc-400"><span>BlogWriter</span><span>Thoughtful content. Clear approvals.</span></div></footer>
    </div>
  );
}
