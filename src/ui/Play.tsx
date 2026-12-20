import { useEffect, useRef } from 'react';
import { startFight, stopFight } from '../play';
import { useUi } from '../story';

/** The score, the clock and the result of the kite fight. */
export function Play() {
  const game = useUi((u) => u.game);
  const cut = useUi((u) => u.cut);
  const time = useUi((u) => u.time);
  const shout = useUi((u) => u.shout);
  const shouts = useUi((u) => u.shouts);
  const best = useUi((u) => u.best);
  const record = useUi((u) => u.record);
  const stop = useRef<HTMLButtonElement>(null);
  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (game === 'on') stop.current?.focus({ preventScroll: true });
    if (game === 'done') again.current?.focus({ preventScroll: true });
  }, [game]);

  if (game === 'off') return null;
  return (
    <section className={`play ${game}`} aria-label="Kite fight">
      {game === 'on' ? (
        <>
          <p className="score">
            <b>{cut}</b> cut
          </p>
          <p className={`clock ${time <= 10 ? 'late' : ''}`}>
            <b>{time}</b> <span>seconds</span>
          </p>
          <button ref={stop} className="plain stop" onClick={stopFight}>
            Stop
          </button>
          {cut === 0 && time < 39 && <p className="how">Sweep your kite across their strings to cut them</p>}
          {shout && (
            <p key={shouts} className="shout" aria-live="polite">
              {shout}
            </p>
          )}
        </>
      ) : (
        <div className="result" role="status">
          <h2>{cut === 0 ? 'They all got away' : `You cut ${cut} ${cut === 1 ? 'kite' : 'kites'}`}</h2>
          <p className="lead">{record ? 'That is your new best.' : best > cut ? `Your best is ${best}.` : 'Can you beat that?'}</p>
          <p className="actions">
            <button ref={again} className="btn" onClick={startFight}>
              Fly again
            </button>
            <button className="link" onClick={stopFight}>
              Back to the story
            </button>
          </p>
        </div>
      )}
    </section>
  );
}
