/** Marks the page while the pointer is over something in the scene that can be clicked. */
const over = (on: boolean) => document.documentElement.classList.toggle('over-kite', on);

export const hoverKite = { onPointerOver: () => over(true), onPointerOut: () => over(false) };
export const hoverIf = (ok: () => boolean) => ({ onPointerOver: () => ok() && over(true), onPointerOut: () => over(false) });
