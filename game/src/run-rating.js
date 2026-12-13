// How well a level was walked, judged against its par route: the fewest steps that fetch the keys
// and reach the way out. Wasted steps and steps in the dark cost stars.
import { totalSeconds } from './run-timer.js';

/** Seconds a quick, sure walker would take over the par route. */
export function parSeconds(par) {
  return Math.round(par * 0.3);
}

export function rateLevel(run) {
  const par = Math.max(1, run.maze.par);
  const stepRatio = run.steps / par;
  const seconds = totalSeconds(run.timer);
  // The level's own bars: [three stars, two stars] as steps over par, set from first-run play
  // in branching warrens (three for about the best fifth of unaided first runs, two to the middle).
  const [threeStars, twoStars] = run.rule.stars;
  let stars = 1;
  if (stepRatio <= threeStars && run.darkSteps === 0) stars = 3;
  else if (stepRatio <= twoStars && run.darkSteps <= 6) stars = 2;
  const titles = ['', 'Smoke and Stumble', 'Steady Flame', 'Wickmaster'];
  return {
    stars,
    title: titles[stars],
    seconds,
    steps: run.steps,
    par,
    wasted: Math.max(0, run.steps - par),
    darkSteps: run.darkSteps,
    underParTime: seconds <= parSeconds(par),
  };
}
