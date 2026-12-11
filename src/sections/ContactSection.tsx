import { useState } from "react";
import MaskHeading from "../components/MaskHeading";
import MagneticButton from "../components/MagneticButton";
import Reveal from "../components/Reveal";
import { profile } from "../data";

type Props = {
  onNavigate: (id: string) => void;
};

export default function ContactSection({ onNavigate }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  return (
    <section id="contact" className="section-space section-shell">
      <div className="contact-shell contact-shell--portal">
        <div className="portal" aria-hidden="true">
          <span className="portal__ring portal__ring--a" />
          <span className="portal__ring portal__ring--b" />
          <span className="portal__ring portal__ring--c" />
          <span className="portal__core" />
          <span className="portal__flare" />
        </div>

        <div className="contact-copy">
          <Reveal>
            <div className="eyebrow">05 — Contact</div>
            <MaskHeading
              lines={["Let's create", "something", "extraordinary."]}
              className="contact-title mt-5"
            />
          </Reveal>

          <Reveal delay={0.15}>
            <p className="mt-6 max-w-xl text-[0.98rem] leading-relaxed text-mist">
              Open to interesting problems across web, Android, and AI. Send a signal — the fastest
              route is email.
            </p>
          </Reveal>

          <Reveal delay={0.25}>
            <div className="mt-9 flex flex-col gap-6">
              <MagneticButton strength={0.18}>
                <a
                  className="contact-link display-font text-2xl sm:text-3xl"
                  href={`mailto:${profile.email}`}
                  data-cursor="EMAIL"
                >
                  {profile.email} <span aria-hidden="true">↗</span>
                </a>
              </MagneticButton>

              <div className="flex flex-wrap gap-3">
                <MagneticButton>
                  <a
                    className="signal-button signal-button--primary"
                    href={`mailto:${profile.email}`}
                    data-cursor="SEND"
                  >
                    Send an email <span aria-hidden="true">→</span>
                  </a>
                </MagneticButton>
                <MagneticButton>
                  <button
                    type="button"
                    className="signal-button signal-button--ghost"
                    onClick={copyEmail}
                    data-cursor={copied ? "COPIED" : "COPY"}
                  >
                    {copied ? "Email copied ✓" : "Copy email"}
                  </button>
                </MagneticButton>
                <MagneticButton>
                  <a
                    className="signal-button signal-button--ghost"
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN"
                  >
                    LinkedIn <span aria-hidden="true">↗</span>
                  </a>
                </MagneticButton>
                <MagneticButton>
                  <a
                    className="signal-button signal-button--ghost"
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN"
                  >
                    GitHub <span aria-hidden="true">↗</span>
                  </a>
                </MagneticButton>
                <MagneticButton>
                  <a
                    className="signal-button signal-button--ghost"
                    href={profile.resume}
                    download
                    data-cursor="SAVE"
                  >
                    Résumé <span aria-hidden="true">↓</span>
                  </a>
                </MagneticButton>
              </div>

              <div className="social-row">
                <a href={profile.github} target="_blank" rel="noreferrer" data-cursor="OPEN">
                  <span>{profile.githubLabel}</span>
                  <span className="social-row__arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
                <a href={profile.linkedin} target="_blank" rel="noreferrer" data-cursor="OPEN">
                  <span>{profile.linkedinLabel}</span>
                  <span className="social-row__arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <footer className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-7 text-xs text-mist sm:flex-row sm:items-center">
        <p>© 2026 {profile.name} — designed and built as an interactive signal field.</p>
        <a
          className="font-semibold text-fog transition-colors hover:text-signal"
          href="#home"
          onClick={(event) => {
            event.preventDefault();
            onNavigate("home");
          }}
        >
          Back to top ↑
        </a>
      </footer>
    </section>
  );
}
