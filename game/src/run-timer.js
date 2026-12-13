// The run clock: real seconds while a level is being played, plus the seconds lost stumbling in
// the dark. It stops the moment the way out is reached.

export function createRunTimer() {
  return { elapsed: 0, penalty: 0, running: true };
}

export function tickRunTimer(timer, seconds) {
  if (timer.running) timer.elapsed += seconds;
}

export function addTimePenalty(timer, seconds) {
  if (timer.running) timer.penalty += seconds;
}

export function stopRunTimer(timer) {
  timer.running = false;
}

export function totalSeconds(timer) {
  return timer.elapsed + timer.penalty;
}

/** 83.46 seconds as "1:23.4". */
export function formatClock(seconds) {
  const whole = Math.max(0, seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole - minutes * 60;
  const tenths = Math.floor(rest * 10) / 10;
  const text = tenths.toFixed(1);
  return `${minutes}:${tenths < 10 ? '0' : ''}${text}`;
}
