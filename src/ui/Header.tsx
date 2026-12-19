import { useEffect, useRef, useState } from 'react';
import { person, sections, type SectionId } from '../content';
import { goToSection } from '../scroll';
import { useUi } from '../story';

export function Header({ onGlance }: { onGlance: () => void }) {
  const active = useUi((u) => u.section);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = menu.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const link = (id: SectionId, label: string, i: number) => (
    <a
      key={id}
      href={`#${id}`}
      aria-current={active === i ? 'true' : undefined}
      onClick={(e) => {
        e.preventDefault();
        setOpen(false);
        goToSection(id);
      }}
    >
      {label}
    </a>
  );

  return (
    <header className="top">
      <a
        className="brand"
        href="#home"
        onClick={(e) => {
          e.preventDefault();
          goToSection('home');
        }}
      >
        {person.name}
      </a>
      <nav aria-label="Sections" className="links">
        {sections.slice(1).map((s, i) => link(s.id, s.label, i + 1))}
      </nav>
      <button className="plain glance-btn" onClick={onGlance}>
        At a glance
      </button>
      <button className="plain menu-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        Menu
      </button>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)} onClick={(e) => e.target === menu.current && setOpen(false)}>
        <button className="plain close" onClick={() => setOpen(false)}>
          Close
        </button>
        <nav aria-label="Sections">{sections.map((s, i) => link(s.id, s.label, i))}</nav>
        <button
          className="plain"
          onClick={() => {
            setOpen(false);
            onGlance();
          }}
        >
          At a glance
        </button>
      </dialog>
    </header>
  );
}
