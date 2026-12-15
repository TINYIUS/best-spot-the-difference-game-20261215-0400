// Deterministic screenshot staging behind ?shot=play|title|win&level=N&found=K.
// It drives the real game object through its own rules (start a picture,
// claim the first K differences, spend a hint) and then freezes the clock,
// so every screenshot is a genuine mid-game frame and the same URL always
// renders the same picture. shots.json lists the four frames we ship.

export function stageShot(game, params) {
  const level = Math.min(3, Math.max(0, (Number(params.get('level')) || 1) - 1));
  game.frozen = true;
  game.unlocked = 3;
  game.startLevel(level);
  const total = game.scene.diffs.length;
  const found = Math.min(total - 2, Math.max(0, Number(params.get('found')) || 0));
  for (let i = 0; i < found; i++) game.claim(i, { silent: true, staged: true });
  game.levelTime = 47 + level * 23 + found * 9;
  game.totalTime = game.levelTime + level * 150;
  game.mistakes = level === 3 ? 2 : 1;
  game.cursor = { panel: 1, x: 300, y: 210, visible: true };
  if (params.get('hint') === '1') game.useHint({ staged: true });
  const name = params.get('shot');
  if (name === 'title') game.screen = 'title';
  else if (name === 'win') { game.screen = 'win'; game.score = 3850; }
  else game.screen = 'play';
  game.toast = null;
  game.floaters.length = 0;
  game.particles.length = 0;
}
