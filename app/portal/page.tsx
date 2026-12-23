"use client";

import Link from "next/link";
import { ArrowUpRight, Trophy, CalendarDays, Users, ShieldCheck, BookOpen, Bell, Globe2, Layers3, Github, ChevronRight } from "lucide-react";
import "./portal.css";

const modules = [
  { title: "Global rankings", desc: "Separate WCA, CUBEVERSE and practice result categories.", icon: Trophy, status: "Foundation", href: "/#rankings" },
  { title: "Competitions", desc: "Event directory, registration and round structure.", icon: CalendarDays, status: "Foundation", href: "/#events" },
  { title: "Clubs", desc: "Discover local cubing clubs and join their community.", icon: Users, status: "Database ready", href: "#roadmap" },
  { title: "Teams", desc: "Create teams, find members and organize practice.", icon: ShieldCheck, status: "Database ready", href: "#roadmap" },
  { title: "Learning", desc: "Tutorial library organized by puzzle and difficulty.", icon: BookOpen, status: "Database ready", href: "#roadmap" },
  { title: "Community feed", desc: "Posts and comments with moderation-first publishing.", icon: Globe2, status: "Database ready", href: "#roadmap" },
  { title: "Notifications", desc: "A private notification inbox for account activity.", icon: Bell, status: "Database ready", href: "#roadmap" },
  { title: "Record verification", desc: "Private evidence, review decisions and trusted results.", icon: Layers3, status: "Foundation", href: "#roadmap" },
];

export default function PortalPage() {
  return (
    <main className="portal-shell">
      <header className="portal-header">
        <Link href="/" className="portal-brand"><span className="portal-cube">C</span><span>CUBE<span>VERSE</span><small>THE UNIVERSE OF SPEEDCUBING</small></span></Link>
        <div className="portal-actions"><Link href="/#rankings">Rankings</Link><Link href="/#events">Events</Link><Link href="/login" className="portal-signin">Sign in <ArrowUpRight size={15}/></Link></div>
      </header>

      <section className="portal-hero">
        <div className="portal-eyebrow"><span/> PLATFORM CONTROL CENTER</div>
        <h1>YOUR WORLD.<br/><em>YOUR NEXT MOVE.</em></h1>
        <p>CUBEVERSE is growing into a complete independent speedcubing ecosystem. Explore the platform foundations and see what is being built next.</p>
        <div className="portal-hero-actions"><Link href="/login" className="portal-primary">Create your account <ArrowUpRight size={16}/></Link><a href="https://github.com/sgsky283-byte/CUBEVERSE" target="_blank" rel="noreferrer" className="portal-secondary"><Github size={15}/> Open source</a></div>
      </section>

      <section className="portal-progress">
        <div><small>BUILD TRACKER</small><strong>40 <span>stages planned</span></strong></div>
        <div className="portal-progress-track"><i/></div>
        <p>Core database foundations expanded. Remaining stages require implementation and verification before launch.</p>
      </section>

      <section className="portal-modules">
        <div className="portal-section-title"><div><small>EXPLORE THE ECOSYSTEM</small><h2>PLATFORM MODULES</h2></div><Link href="/#about">About CUBEVERSE <ChevronRight size={15}/></Link></div>
        <div className="portal-grid">
          {modules.map((item) => {
            const Icon = item.icon;
            return <Link className="portal-card" href={item.href} key={item.title}>
              <div className="portal-card-top"><Icon size={20}/><span>{item.status}</span></div>
              <h3>{item.title}</h3><p>{item.desc}</p><div className="portal-card-link">Explore module <ArrowUpRight size={14}/></div>
            </Link>;
          })}
        </div>
      </section>

      <section className="portal-roadmap" id="roadmap">
        <div><small>TRANSPARENT DEVELOPMENT</small><h2>BUILT IN PUBLIC.<br/><em>VERIFIED STEP BY STEP.</em></h2><p>The 40-stage roadmap tracks what has a real database foundation and what still needs interface work, automation, and live testing.</p></div>
        <Link href="https://github.com/sgsky283-byte/CUBEVERSE/blob/main/docs/ROADMAP_40_STAGES.md" target="_blank" className="portal-primary">View 40-stage roadmap <ArrowUpRight size={16}/></Link>
      </section>

      <footer className="portal-footer"><Link href="/" className="portal-brand"><span className="portal-cube">C</span><span>CUBE<span>VERSE</span></span></Link><p>Independent speedcubing community · Not affiliated with the WCA.</p><span>© 2026 CUBEVERSE</span></footer>
    </main>
  );
}
