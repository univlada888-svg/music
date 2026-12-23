const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link && menu.getAttribute('aria-expanded') === 'true') {
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    setMenu(false);
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 860px)').addEventListener('change', () => setMenu(false));

const dialog = document.querySelector('#demo');
const openDemo = document.querySelector('#open-demo');
const form = document.querySelector('#demo-form');
const email = document.querySelector('#demo-email');
const error = document.querySelector('#email-error');
const status = document.querySelector('#demo-status');

function clearFeedback() {
  error.textContent = '';
  status.textContent = '';
  email.removeAttribute('aria-invalid');
}

openDemo.addEventListener('click', () => dialog.showModal());
function closeDemo() {
  form.reset();
  clearFeedback();
  dialog.close();
  openDemo.focus();
}

dialog.querySelector('.close').addEventListener('click', closeDemo);
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeDemo();
});

email.addEventListener('input', clearFeedback);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearFeedback();
  if (!email.validity.valid) {
    error.textContent = email.validity.valueMissing ? 'Введите тестовый email.' : 'Проверьте формат email.';
    email.setAttribute('aria-invalid', 'true');
    email.focus();
    return;
  }
  status.textContent = 'Проверка пройдена. Данные не отправлены.';
});


const trackPlayers = document.querySelectorAll('.tracklist audio, #anthem-player, #evening audio');
trackPlayers.forEach((player) => {
  player.addEventListener('play', () => {
    trackPlayers.forEach((other) => {
      if (other !== player) other.pause();
    });
  });
});

const releaseSoundButtons = document.querySelectorAll('.release-sound');
let releaseSound = true;
try { releaseSound = localStorage.getItem('release-sound') !== 'off'; } catch {}
let releaseAudio;

function updateReleaseSound() {
  releaseSoundButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(releaseSound));
  });
}
function prepareReleaseAudio() {
  if (!releaseSound) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  try {
    releaseAudio ??= new AudioContext();
    if (releaseAudio.state === 'suspended') releaseAudio.resume().catch(() => {});
  } catch {}
}
let releaseClickBuffer;
function playReleaseClick() {
  if (!releaseSound || releaseAudio?.state !== 'running') return;
  if (!releaseClickBuffer) {
    const sampleRate = releaseAudio.sampleRate;
    releaseClickBuffer = releaseAudio.createBuffer(1, Math.ceil(sampleRate * .012), sampleRate);
    const samples = releaseClickBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const attack = Math.min(1, i / (sampleRate * .0004));
      samples[i] = (Math.random() * 2 - 1) * attack * Math.exp(-i / (sampleRate * .0018)) * .18;
    }
  }
  const click = releaseAudio.createBufferSource();
  click.buffer = releaseClickBuffer;
  click.connect(releaseAudio.destination);
  click.start();
}
releaseSoundButtons.forEach((button) => {
  button.addEventListener('click', () => {
    releaseSound = !releaseSound;
    try { localStorage.setItem('release-sound', releaseSound ? 'on' : 'off'); } catch {}
    updateReleaseSound();
    prepareReleaseAudio();
  });
});
updateReleaseSound();

document.querySelectorAll('.release-carousel').forEach((carousel) => {
  const rail = carousel.querySelector('.release-rail');
  const cards = Array.from(rail.children);
  const featuredIndex = cards.findIndex((card) => card.hasAttribute('data-release-center'));
  let position = featuredIndex >= 0 ? featuredIndex : Math.min(1, cards.length - 1);
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let distance = 0;
  let startPosition = 0;
  let dragged = false;

  function render(next) {
    if (Math.round(next) !== Math.round(position)) playReleaseClick();
    position = next;
    cards.forEach((card, index) => {
      const count = cards.length;
      const offset = ((index - position + count / 2) % count + count) % count - count / 2;
      const visible = Math.abs(index - Math.round(position) - Math.round((index - Math.round(position)) / count) * count) <= 2;
      card.style.setProperty('--shift', offset * 76 + '%');
      card.style.setProperty('--turn', -offset * 13 + 'deg');
      card.style.setProperty('--scale', Math.max(.65, 1 - Math.abs(offset) * .12));
      card.style.zIndex = String(Math.round(100 - Math.abs(offset) * 10));
      card.style.visibility = visible ? 'visible' : 'hidden';
      card.inert = !visible;
    });
  }
  render(position);
  carousel.querySelector('.release-spin').addEventListener('click', () => { prepareReleaseAudio(); render(Math.round(position) + 1); });
  rail.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    prepareReleaseAudio();
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    distance = 0;
    startPosition = position;
    dragged = false;
  });
  rail.addEventListener('pointermove', (event) => {
    if (pointerId !== event.pointerId) return;
    distance = startX - event.clientX;
    if (!dragged && (Math.abs(distance) < 8 || Math.abs(distance) <= Math.abs(event.clientY - startY))) return;
    if (!dragged) rail.setPointerCapture(event.pointerId);
    dragged = true;
    rail.classList.add('is-dragging');
    render(startPosition + distance / Math.max(34, rail.clientWidth / 6));
  });
  function stop(event) {
    if (pointerId !== event.pointerId) return;
    if (event.type === 'lostpointercapture' && event.target !== rail) return;
    pointerId = null;
    rail.classList.remove('is-dragging');
    let next = Math.round(position);
    if (event.type === 'pointerup' && dragged && Math.abs(distance) >= 20 && next === Math.round(startPosition)) {
      next += Math.sign(distance);
    }
    render(next);
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((event) => rail.addEventListener(event, stop));
  rail.addEventListener('pointerleave', (event) => {
    if (!dragged && event.pointerType === 'mouse') pointerId = null;
  });
  rail.addEventListener('click', (event) => {
    if (dragged && event.detail) event.preventDefault();
  });
  rail.addEventListener('dragstart', (event) => event.preventDefault());
  rail.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    prepareReleaseAudio();
    render(Math.round(position) + (event.key === 'ArrowLeft' ? -1 : 1));
  });
});

function bindKaraoke(lyrics, recordings) {
  if (!lyrics) return;
  const tracks = recordings.map(({ player, prefix }) => {
    const attribute = (name) => prefix ? `${prefix}-${name}` : name;
    const cues = Array.from(lyrics.querySelectorAll(`[data-${attribute('start')}]`), (line) => ({
      line,
      start: Number(line.getAttribute(`data-${attribute('start')}`)),
      end: Number(line.getAttribute(`data-${attribute('end')}`) ?? Infinity),
      words: Array.from(line.querySelectorAll(`[data-${attribute('word-start')}]`), (word) => ({
        word,
        start: Number(word.getAttribute(`data-${attribute('word-start')}`))
      }))
    }));
    return { player, cues };
  });
  let activeTrack;
  let activeCue;
  let frame;

  function syncLyrics() {
    const { player, cues } = activeTrack;
    const time = player.currentTime;
    const cue = player.ended ? undefined : cues.findLast(({ start, end }) => start <= time && time < end);
    if (cue !== activeCue) {
      activeCue?.line.removeAttribute('aria-current');
      activeCue?.words.forEach(({ word }) => word.classList.remove('is-sung'));
      activeCue = cue;
      if (cue) {
        cue.line.setAttribute('aria-current', 'true');
        lyrics.scrollTop = cue.line.offsetTop - (lyrics.clientHeight - cue.line.offsetHeight) / 2;
      }
    }
    cue?.words.forEach(({ word, start }) => word.classList.toggle('is-sung', start <= time));
  }

  function tick() {
    syncLyrics();
    if (!activeTrack.player.paused && !activeTrack.player.ended) frame = requestAnimationFrame(tick);
  }

  tracks.forEach((track) => {
    track.player.addEventListener('play', () => {
      activeTrack = track;
      cancelAnimationFrame(frame);
      tick();
    });
    ['pause', 'seeked', 'ended'].forEach((event) => {
      track.player.addEventListener(event, () => {
        if (activeTrack === track) syncLyrics();
      });
    });
  });
}

bindKaraoke(document.querySelector('#anthem .anthem-lyrics'), [
  { player: document.querySelector('#anthem-player') }
]);
bindKaraoke(document.querySelector('#evening .anthem-lyrics'), [
  { player: document.querySelector('#evening audio[aria-labelledby="evening-poem-label"]') },
  { player: document.querySelector('#evening audio[aria-labelledby="evening-song-label"]'), prefix: 'song' }
]);
