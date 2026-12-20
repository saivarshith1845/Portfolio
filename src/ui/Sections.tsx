import type { KeyboardEvent, ReactNode } from 'react';
import { certificates, finathon, milestones, person, projects, sections, skills, type SectionId } from '../content';
import { pickHonour, pickSkill } from '../pick';
import { startFight } from '../play';
import { goTo, goToSection } from '../scroll';
import { setUi, story, useUi } from '../story';
import { Beat } from './Beat';
import { CopyEmail } from './Dialogs';
import { Logo } from './Logo';

function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  return (
    <section id={id} aria-label={sections.find((s) => s.id === id)!.label} className={`part ${id}`}>
      {children}
    </section>
  );
}

const Out = ({ href, children, className = 'link' }: { href: string; children: ReactNode; className?: string }) => (
  <a className={className} href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export function Home({ onReplay }: { onReplay?: () => void }) {
  return (
    <Section id="home">
      <Beat from={-1} to={0.6} className="side hero">
        <h1>
          <span>Sai</span> <span>Varshith</span>
        </h1>
        <p className="lead">I'm a second-year B.Tech student in Hyderabad, studying data science and building for the web.</p>
        <p className="actions">
          <button className="btn" onClick={() => goToSection('projects')}>
            See my work
          </button>
          {onReplay && (
            <button className="btn fight" onClick={startFight}>
              Play kite fight
            </button>
          )}
          <button className="link" onClick={() => goToSection('contact')}>
            Get in touch
          </button>
        </p>
      </Beat>
      <Beat from={-1} to={0.14} className="hint">
        <button className="plain" onClick={() => goToSection('about')}>
          Scroll to follow the string
        </button>
        {onReplay && (
          <button className="plain" onClick={onReplay}>
            Replay the launch
          </button>
        )}
      </Beat>
    </Section>
  );
}

export function About() {
  return (
    <Section id="about">
      <Beat from={1.02} to={1.82} className="side">
        <h2>Hello, I'm Sai.</h2>
        <p className="lead">I'm a second-year Computer Science and Engineering student at MLR Institute of Technology, specializing in Data Science.</p>
        <p>I'm interested in building web applications and creating interactive digital experiences, combining clean design with thoughtful visual details.</p>
        <p>
          Right now I'm working on{' '}
          <button className="link" onClick={() => goTo(4.27)}>
            StudyFlow
          </button>
          , and I'm open for collaborations.
        </p>
        <img className="still-photo" src="/images/sai-varshith.webp" alt="Portrait of Sai Varshith" width={900} height={1165} loading="lazy" />
      </Beat>
    </Section>
  );
}

export function Education() {
  return (
    <Section id="education">
      <Beat from={2.12} to={2.92} className="side top-left">
        <h2>Second year, still building.</h2>
        <p className="lead">MLR Institute of Technology, Hyderabad</p>
        <p>B.Tech in Computer Science and Engineering, specializing in Data Science.</p>
      </Beat>
    </Section>
  );
}

const arrows: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function Skills() {
  const active = useUi((u) => u.skill);
  const onKey = (e: KeyboardEvent) => {
    const step = arrows[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (active + step + skills.length) % skills.length;
    pickSkill(n);
    document.getElementById(`skill-${n}`)?.focus();
  };
  return (
    <Section id="skills">
      <Beat from={3.06} to={3.88} className="skills-panel">
        <h2>What I work with</h2>
        <div className="skill-body">
          <div role="tablist" aria-label="Skills" className="tabs" onKeyDown={onKey}>
            {skills.map((s, i) => (
              <button
                key={s.name}
                id={`skill-${i}`}
                role="tab"
                aria-selected={i === active}
                aria-controls="skill-text"
                tabIndex={i === active ? 0 : -1}
                onClick={() => pickSkill(i)}
              >
                {s.name}
              </button>
            ))}
          </div>
          <div id="skill-text" role="tabpanel" aria-labelledby={`skill-${active}`} className="skill-text">
            <p className="lead" key={active}>{skills[active].text}</p>
          </div>
        </div>
        <dl className="skill-list">
          {skills.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>{s.text}</dd>
            </div>
          ))}
        </dl>
      </Beat>
    </Section>
  );
}

export function Projects({ moving }: { moving: boolean }) {
  return (
    <Section id="projects">
      <h2 className="sr">Projects</h2>
      {projects.map((p, i) => (
        <Beat key={p.id} from={4.16 + i * 0.28} to={4.395 + i * 0.28} className="side">
          <h3 className="big">
            <Logo id={p.id} />
            {p.name}
          </h3>
          <p className="lead">{p.summary}</p>
          <p>
            {p.kind}. {p.status}. Built with {p.builtWith.slice(0, 3).join(', ')} and more.
          </p>
          <p className="actions">
            <button className="btn" onClick={() => setUi({ project: p.id })}>
              About {p.name}
            </button>
            {moving && (
              <button className="link" onClick={() => (story.burst = 'middle')}>
                Scatter the kites
              </button>
            )}
            {p.links.length > 1 && <Out href={p.links[0].href}>{p.links[0].label}</Out>}
          </p>
          <img className="still-kite" src={p.kite} alt="" width={720} height={780} loading="lazy" />
        </Beat>
      ))}
    </Section>
  );
}

export function Achievements({ moving }: { moving: boolean }) {
  const n = useUi((u) => u.lanterns);
  const honour = useUi((u) => u.honour);
  const entry = (i: number, title: string, text: string) => (
    <li key={title}>
      {moving ? (
        <button aria-pressed={honour === i} onClick={() => pickHonour(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && pickHonour(i)}>
          <b>{title}</b>
          <span>{text}</span>
        </button>
      ) : (
        <>
          <b>{title}</b>
          <span>{text}</span>
        </>
      )}
    </li>
  );
  return (
    <Section id="achievements">
      <Beat from={5.04} to={5.5} className="side prize">
        <h2>
          <span className="third">3rd place</span> at Finathon
        </h2>
        <p className="lead">{finathon.text}</p>
        <p className="hours" aria-hidden>
          <b>{n}</b> of {finathon.hours} hours
        </p>
        {moving && (
          <p className="actions">
            <button className="btn gold" onClick={() => {
                story.rockets++;
                // fireworks wait for the night to come round
                if (story.target < 5.33) goTo(5.38);
              }}>
              Set off a firework
            </button>
          </p>
        )}
        <details>
          <summary>What the prototype covered</summary>
          <ul>
            {finathon.scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </details>
      </Beat>
      <Beat from={5.55} to={5.748} className="side">
        <h3 className="big">More hackathons</h3>
        <ul className="miles">
          {milestones.map((m, i) => entry(i, `${m.name}, ${m.when}`, m.text))}
        </ul>
      </Beat>
      <Beat from={5.79} to={5.955} className="side certs">
        <h3 className="big">Certificates</h3>
        <ul className="miles">
          {certificates.map((c, i) => entry(milestones.length + i, c.name, `${c.by}, ${c.when}`))}
        </ul>
      </Beat>
    </Section>
  );
}

export function Contact() {
  return (
    <Section id="contact">
      <Beat from={6.04} to={9} className="side">
        <h2>Let's build something worth seeing.</h2>
        <p className="email">
          <a href={`mailto:${person.email}`}>{person.email}</a>
        </p>
        <p className="actions">
          <CopyEmail />
          <Out href={person.github}>GitHub</Out>
          <Out href={person.linkedin}>LinkedIn</Out>
        </p>
        <footer>
          <span>{person.name}, B.Tech CSE (Data Science)</span>
          <button className="plain" onClick={() => goToSection('home')}>
            Back to the start
          </button>
        </footer>
      </Beat>
    </Section>
  );
}
