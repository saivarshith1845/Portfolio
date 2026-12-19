import { getUi, override, setUi, story } from './story';

/** Choose a skill by hand. The scroll takes over again once the page moves. */
export function pickSkill(i: number) {
  override.skill = i;
  override.at = story.target;
  override.launches++;
  setUi({ skill: i });
}

/** The same for the hackathon and certificate lanterns. */
export function pickHonour(i: number) {
  if (getUi().honour === i && override.honour === i) return;
  override.honour = i;
  override.honourAt = story.target;
  override.honours++;
  setUi({ honour: i });
}
