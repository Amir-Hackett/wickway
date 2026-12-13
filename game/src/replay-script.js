// Scripted replays from the page address, for repeatable screenshots and play-tests:
//   ?seed=7&level=3&replay=R4D2L3F...  plays those commands through the real game loop.
// A command is a letter and an optional count: U D L R walk, F flare, P pick the wall ahead,
// N press Enter (next warren), w wait a tenth of a second. Walking takes 0.2 s a step, the pace
// of a player holding a key, so the clock and the animations show real play.

export const STEP_SECONDS = 0.2;
export const WAIT_SECONDS = 0.1;

export function parseReplay(text) {
  const commands = [];
  const pattern = /([UDLRFPNw])(\d*)/g;
  let match;
  while ((match = pattern.exec(text ?? '')) !== null) {
    const count = match[2] === '' ? 1 : Math.min(9999, Number.parseInt(match[2], 10));
    for (let index = 0; index < count; index += 1) commands.push(match[1]);
  }
  return commands;
}

/** Run-length encode a list of command letters ("RRRD" as "R3D"). */
export function encodeReplay(commands) {
  let text = '';
  for (let index = 0; index < commands.length; ) {
    let count = 1;
    while (commands[index + count] === commands[index]) count += 1;
    text += commands[index] + (count > 1 ? count : '');
    index += count;
  }
  return text;
}

/** What the page address asks for: the run's seed, the first level and the replay, if any. */
export function readLaunchOptions(search) {
  const params = new URLSearchParams(search);
  const seed = Number.parseInt(params.get('seed') ?? '', 10);
  const level = Number.parseInt(params.get('level') ?? '', 10);
  return {
    seed: Number.isInteger(seed) ? seed >>> 0 : null,
    level: Number.isInteger(level) ? Math.max(0, level - 1) : 0,
    replay: params.has('replay') ? parseReplay(params.get('replay')) : null,
    screen: params.get('screen'),
  };
}
