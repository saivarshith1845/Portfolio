import { useEffect, useRef, useState, type ReactNode } from 'react';
import { person, projects, skills } from '../content';
import { goTo, pauseScroll } from '../scroll';
import { setUi, useUi } from '../story';
import { Logo } from './Logo';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}

function Sheet({ open, onClose, label, children, className = '' }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    pauseScroll(open);
  }, [open]);
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} data-lenis-prevent>
      <div className="sheet-in">
        {children}
        <button className="plain close" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}

export function ProjectSheet() {
  const id = useUi((u) => u.project);
  const last = useRef(projects[0]);
  const p = projects.find((x) => x.id === id) ?? last.current;
  last.current = p;
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <Sheet open={!!id} onClose={() => setUi({ project: null })} label={p.name}>
      {p.shot && <img className="shot" src={p.shot.src} alt={p.shot.alt} width={1280} height={800} />}
      <h2>
        <Logo id={p.id} />
        {p.name}
      </h2>
      <p className="quiet">
        {p.kind}. {p.status}.
      </p>
      <p>{p.detail}</p>
      <div className="cols">
        <div>
          <h3>What it does</h3>
          <ul>
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Built with</h3>
          <p>{p.builtWith.join(', ')}</p>
          {p.note && <p>{p.note}</p>}
        </div>
      </div>
      <p className="actions">
        {p.links.map((l, i) => (
          <a key={l.href} className={i === 0 ? 'btn' : 'link'} href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
        <button
          className="link"
          onClick={() => {
            setUi({ project: next.id });
            goTo(4.27 + projects.indexOf(next) * 0.28);
          }}
        >
          Next: {next.name}
        </button>
      </p>
    </Sheet>
  );
}

const copyLabel = { idle: 'Copy email', done: 'Email copied', failed: "Couldn't copy" };

export function CopyEmail() {
  const [state, setState] = useState<keyof typeof copyLabel>('idle');
  return (
    <button
      className="link"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(person.email);
          setState('done');
        } catch {
          setState('failed');
        }
        setTimeout(() => setState('idle'), 2400);
      }}
    >
      <span aria-live="polite">{copyLabel[state]}</span>
    </button>
  );
}

/** The whole portfolio on one card, for anyone in a hurry. */
export function GlanceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} label="At a glance" className="glance">
      <div className="who">
        <img src="/images/sai-varshith-small.webp" alt="Sai Varshith" width={480} height={622} loading="lazy" />
        <div>
          <h2>{person.name}</h2>
          <p>{person.role}</p>
          <p className="quiet">{person.place}</p>
        </div>
      </div>
      <dl>
        <dt>Studying</dt>
        <dd>B.Tech CSE (Data Science), 2nd year, MLR Institute of Technology</dd>
        <dt>Working on</dt>
        <dd>StudyFlow, an AI study platform</dd>
        <dt>Projects</dt>
        <dd>{projects.map((p) => p.name).join(', ')}</dd>
        <dt>Skills</dt>
        <dd>{skills.map((s) => s.name).join(', ')}</dd>
        <dt>Award</dt>
        <dd>3rd place, Finathon</dd>
        <dt>Available</dt>
        <dd>Open for collaborations</dd>
      </dl>
      <p className="actions">
        <a className="btn" href={`mailto:${person.email}`}>
          Email me
        </a>
        <a className="link" href={person.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a className="link" href={person.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </p>
    </Sheet>
  );
}
