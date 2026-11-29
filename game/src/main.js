// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between six screens: title,
// intro, fight, round end, match end and paused.
//
// ?shot=cover|fight|ko|winner stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot. The shot path
// paints synchronously, so no animation frame is needed before the capture.
//
// window.__fight exposes the live match for play-testing: the screen, the
// round, the timer, each fighter's health, pose and position.
import { STEP } from './config.js';
import { createInput, P1_KEYS, P2_KEYS, BUTTONS } from './input.js';
import { createMatch, stepMatch, startMatch, togglePause, SCREENS } from './match.js';
import { createRenderer } from './render.js';
import { sound, unlockSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = {
  match: createMatch(),
  sparks: [],
  hitStop: 0,
  shake: 0,
  hoverStart: false,
  hoverRematch: false,
  time: 0,
};
const renderer = createRenderer(canvas);

window.__fight = {
  get screen() {
    return state.match.screen;
  },
  get round() {
    return state.match.round;
  },
  get timer() {
    return state.match.timer;
  },
  get wins() {
    return state.match.wins;
  },
  fighters: state.match.fighters,
  get sparks() {
    return state.sparks;
  },
};

function inside(button, click) {
  return (
    click.x >= button.x &&
    click.x <= button.x + button.w &&
    click.y >= button.y &&
    click.y <= button.y + button.h
  );
}

function runShot(name) {
  stageShot(name, state);
  renderer.draw(state, 1.2);
  renderer.draw(state, 1.2);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      state.time += STEP;
      step(state, input);
      input.endStep();
    }
    renderer.draw(state, state.time);
    requestAnimationFrame(frame);
  }

  function step(st, input) {
    const match = st.match;
    const clicks = input.takeClicks();
    for (const click of clicks) {
      unlockSound();
      if (match.screen === SCREENS.TITLE && inside(BUTTONS.start, click)) {
        startMatch(st);
        announce('Round 1. Fight!');
        return;
      }
      if (match.screen === SCREENS.MATCH_END && inside(BUTTONS.rematch, click)) {
        startMatch(st);
        announce('Round 1. Fight!');
        return;
      }
    }
    if (input.confirmPressed()) {
      unlockSound();
      if (match.screen === SCREENS.TITLE || match.screen === SCREENS.MATCH_END) {
        startMatch(st);
        announce('Round 1. Fight!');
        return;
      }
    }
    if (input.rematchPressed() && match.screen === SCREENS.MATCH_END) {
      startMatch(st);
      announce('Round 1. Fight!');
      return;
    }
    if (input.pausePressed()) {
      togglePause(st);
      return;
    }
    if (input.anyPressed()) unlockSound();
    stepMatch(st, input, [P1_KEYS, P2_KEYS], sound);
  }

  // Track the mouse for button hover.
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (1280 / rect.width);
    const y = (event.clientY - rect.top) * (720 / rect.height);
    state.hoverStart = inside(BUTTONS.start, { x, y });
    state.hoverRematch = inside(BUTTONS.rematch, { x, y });
  });

  announce('Rooftop Rumble. Press Enter or click START FIGHT to begin.');
  requestAnimationFrame(frame);
}

if (shot) {
  runShot(shot);
} else {
  runGame();
}
