"use client";

import { useRef, useState } from "react";
import ClientReviews from "./client-reviews";
import PrintGallery from "./print-gallery";
import PhotoLightbox from "./photo-lightbox";
import StudioMotion from "./studio-motion";
import { photos, imageUrl, type SourceRect } from "./gallery-photos";
import "./studio.css";
import Image from "next/image";
import { Aperture, ArrowRight, ArrowUpRight, Check, ChevronDown, Film, Instagram, Mail, Menu, X } from "lucide-react";

const portfolioUrl = "https://hailshcreative.pic-time.com/portfolio";
const portfolioEmbed = "https://hailshcreative.pic-time.com/client?headless=true";
const formEndpoint = "https://formspree.io/f/xeergwpg";
const emptyForm = { name: "", email: "", service: "", date: "", details: "" };
const selections = [0, 6, 8, 1, 2, 7, 9, 10];
const services = [
  { name: "Weddings", value: "Wedding", description: "The ceremony, the celebration, and the moments in between." },
  { name: "Events", value: "Event", description: "Coverage of the room, the people, and the energy of the night." },
  { name: "Real estate", value: "Real estate", description: "Listing photographs and walkthrough videos that show how a space flows." },
  { name: "Portraits", value: "Portrait", description: "Personal portraits, from studio sessions to outdoor settings." },
  { name: "Graduations", value: "Graduation", description: "Caps, gowns, and the people who helped you get here." },
  { name: "Lifestyle", value: "Lifestyle", description: "On-location imagery for individuals and brands." },
];

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

export default function Home() {
  const [selected, setSelected] = useState<{ initial: number; source?: SourceRect } | null>(null);
  const proofOpener = useRef<HTMLButtonElement | null>(null);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  async function sendInquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("idle");
    try {
      const response = await fetch(formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...form,
          _subject: "New " + form.service + " inquiry from " + form.name,
        }),
      });
      if (!response.ok) throw new Error("Inquiry failed");
      setForm(emptyForm);
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  function closeAndJump(id: string) {
    setMenuOpen(false);
    jumpTo(id);
  }

  return (
    <main className="studio">
      <StudioMotion />
      <header className="site-header">
        <div className="shell header-inner">
          <a href="#top" className="brand" aria-label="Hailsh Creative home">
            <Image src="/logo/hailsh-mark.svg" alt="" width={48} height={48} className="brand-mark" priority />
            <span className="brand-name"><strong>HAILSH</strong><small>CREATIVE PHOTOGRAPHY</small></span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="#work">The work</a>
            <a href="#services">Services</a>
            <a href="#about">About</a>
          </nav>
          <a href="#inquire" className="header-book press-control">Let&apos;s talk <ArrowUpRight size={17} strokeWidth={1.6} /></a>
          <button type="button" className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
        {menuOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <button onClick={() => closeAndJump("work")}>The work</button>
            <button onClick={() => closeAndJump("services")}>Services</button>
            <button onClick={() => closeAndJump("about")}>About</button>
            <button onClick={() => closeAndJump("inquire")}>Book a session <ArrowUpRight size={19} /></button>
          </nav>
        )}
      </header>

      <section data-motion-section id="top" className="hero">
        <div className="gallery-tour">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <div className="hero-topline"><span className="small-rule" /> Washington, DC · Maryland · Virginia</div>
            <h1>Photographs<br />that feel <em>like you.</em></h1>
            <p>Weddings, events, portraits, and real estate, photographed in Washington, DC, Maryland, and Virginia.</p>
            <div className="hero-actions">
              <a href={portfolioUrl} className="hero-photos press-control">
                <span className="iris" aria-hidden="true"><Aperture size={22} strokeWidth={1.6} /></span>
                View all photos
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <a href="#inquire" className="hero-book press-control">Book a session <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <PrintGallery />
        </div>
        </div>
        
      </section>

      <section data-motion-section id="work" className="work-section section-anchor">
        <div className="shell">
          <div className="section-heading">
            <div><p className="eyebrow">Selected work</p><h2>The contact <em>sheet.</em></h2></div>
            <a className="text-link" href={portfolioUrl}>View all photos on Pic-Time <ArrowUpRight size={17} /></a>
          </div>
          <div className="sample-grid filmstrip">
            {selections.map(index => (
              <button type="button" className="sample-card" data-wide={photos[index].width > photos[index].height} key={photos[index].file} aria-label={"Open " + photos[index].title} onClick={e => {
                proofOpener.current = e.currentTarget;
                setSelected({ initial: index, source: e.currentTarget.querySelector("img")?.getBoundingClientRect() });
              }}>
                <span className="sample-photo"><Image src={imageUrl(index)} alt={photos[index].alt} fill unoptimized loading="lazy" /></span>
                <span className="sample-caption"><span>{photos[index].title}</span><ArrowUpRight size={17} /></span>
              </button>
            ))}
          </div>
          <details className="portfolio-drawer" onToggle={e => setEmbedOpen(e.currentTarget.open)}>
            <summary>Browse the complete portfolio here <ChevronDown size={19} /></summary>
            {embedOpen && <div className="portfolio-frame">
              <iframe title="Hailsh Creative photography portfolio" src={portfolioEmbed} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
            </div>}
          </details>
        </div>
      </section>

      <section data-motion-section id="services" className="services-section section-anchor">
        <div className="shell services-grid">
          <div className="services-intro">
            <p className="eyebrow">Photography services</p>
            <h2>What are you<br /><em>planning?</em></h2>
            <div className="lens-object" aria-hidden="true"><div className="lens-shadow" /><div className="lens-barrel"><div className="lens-front"><Aperture /></div></div></div>
            <a className="text-link" href="#inquire">Tell me what you have in mind <ArrowUpRight size={17} /></a>
          </div>
          <div className="service-list">
            {services.map((service) => (
              <a href="#inquire" className="service-row" key={service.value} onClick={() => setForm(f => ({ ...f, service: service.value }))}>
                <span className="index-tab" aria-hidden="true" />
                <span className="service-copy"><strong>{service.name}</strong><small>{service.description}</small></span>
                <ArrowUpRight size={21} strokeWidth={1.5} />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section data-motion-section id="about" className="about-section section-anchor">
        <div className="shell about-grid">
          <div className="print-stack">
            <div className="print-under" aria-hidden="true"><Image src="/portfolio/embroidery.webp" alt="" fill sizes="(max-width: 900px) 80vw, 35vw" unoptimized /></div>
          <a className="about-photo" href={portfolioUrl} target="_blank" rel="noopener noreferrer" aria-label="View more Hailsh Creative photography on Pic-Time">
            <Image src="/portfolio/coffee-portrait.webp" alt="Studio portrait of a woman in a warm brown hijab holding a coffee cup" fill unoptimized />
            <span className="about-signature">
              <Image src="/logo/hailsh-mark.svg" alt="" width={40} height={40} />
              <span>Hailsh Creative</span>
            </span>
          </a>
          </div>
          <div className="about-copy">
            <p className="eyebrow">Behind the camera</p>
            <h2>Good photos start with <em>feeling comfortable.</em></h2>
            <p>I&apos;m Haileleul, a DMV-based photographer. I create clean, confident images while making the experience feel easy and natural. I&apos;ll guide you when you need it and leave room for the moments that happen on their own.</p>
            <a className="text-link" href="#inquire">Let&apos;s make something together <ArrowUpRight size={17} /></a>
          </div>
        </div>
      </section>

      <ClientReviews />

      <section data-motion-section id="inquire" className="inquire-section section-anchor">
        <div className="shell inquire-grid">
          <div className="inquire-intro">
            <p className="eyebrow">Book a shoot</p>
            <h2>Let&apos;s make<br />it <em>happen.</em></h2>
            <p>Tell me what you&apos;re planning. I&apos;ll reply by email with availability and next steps. </p>
            <div className="mail-object" aria-hidden="true"><span className="mail-card"><Aperture /></span><span className="mail-pocket" /></div>
            <div className="contact-links">
              <a href="mailto:hailshbusiness@gmail.com"><Mail size={19} strokeWidth={1.5} /> hailshbusiness@gmail.com</a>
              <a href="https://instagram.com/hailsh_creative" target="_blank" rel="noopener noreferrer"><Instagram size={19} strokeWidth={1.5} /> @hailsh_creative</a>
            </div>
          </div>
          <form className="inquiry-form" onSubmit={sendInquiry}>
            <div className="form-heading"><span>Start your inquiry</span><Aperture size={16} aria-hidden="true" /></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="name">Your name <span>*</span></label><input id="name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" autoComplete="name" required /></div>
              <div className="field"><label htmlFor="email">Email address <span>*</span></label><input id="email" name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></div>
              <div className="field"><label htmlFor="service">What are you booking? <span>*</span></label><select id="service" name="service" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} required><option value="" disabled>Select a session</option>{services.map(s => <option key={s.value} value={s.value}>{s.name}</option>)}<option>Other</option></select></div>
              <div className="field"><label htmlFor="date">Preferred date <span className="optional">(if known)</span></label><input id="date" name="date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="field field-full"><label htmlFor="details">Tell me a little more <span className="optional">(optional)</span></label><textarea id="details" name="details" rows={3} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Your ideas, location, or anything I should know" /></div>
            </div>
            <button className="submit-button press-control" type="submit" disabled={submitting}>{submitting ? "Sending your inquiry…" : "Send inquiry"} <ArrowRight size={20} strokeWidth={1.7} /></button>
            <p className="form-note">I&apos;ll be in touch by email soon.</p>
            <p className={"form-status " + status} role="status" aria-live="polite">
              {status === "success" && <><Check size={18} /> Thank you! Your inquiry was sent. I&apos;ll be in touch soon.</>}
              {status === "error" && <>The form couldn&apos;t send. Please email me at <a href="mailto:hailshbusiness@gmail.com">hailshbusiness@gmail.com</a>.</>}
            </p>
          </form>
        </div>
      </section>

      <footer data-motion-section className="site-footer">
        <div className="shell footer-inner">
          <div><strong>Hailsh <em>Creative</em></strong><span>Photography with feeling.</span></div>
          <div><span>Washington, DC · Maryland · Virginia</span><span>© {new Date().getFullYear()} Hailsh Creative</span></div>
          <a className="rewind-link" href="#top"><Film size={18} /> Back to top ↑</a>
        </div>
      </footer>
      {selected && <PhotoLightbox {...selected} dismiss={() => {
        setSelected(null);
        requestAnimationFrame(() => proofOpener.current?.focus({ preventScroll: true }));
      }} />}
    </main>
  );
}
