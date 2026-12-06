const symbols = [
  { src: "./kauha.jpg", alt: "Kauha" },
  { src: "./poop.jpeg", alt: "Kakka" },
];
const tracks = [...document.querySelectorAll(".reel-track")];
const stake = document.querySelector(".stake");
const stakeValue = document.querySelector(".stake-value");
const play = document.querySelector(".play");
const result = document.querySelector("#result");
const formatStake = new Intl.NumberFormat("fi-FI", { minimumFractionDigits: 2 });
const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
const audio = AudioContextClass ? new AudioContextClass() : null;
const normalSound = loadSound("normal.mp3", 3831);
const nearMissSounds = [loadSound("eieiei.mp3", 2833), loadSound("tuleko.mp3", 2740)];
const nearMissRow = 0b100;
const otherRows = [0b001, 0b010, 0b011, 0b101, 0b110, 0b111];
let stakeStep = 0;

async function loadSound(file, fallbackDuration) {
  try {
    if (audio) {
      const response = await fetch(`./${file}`);
      if (response.ok) {
        const buffer = await audio.decodeAudioData(await response.arrayBuffer());
        return { buffer, duration: buffer.duration * 1000 };
      }
    }
  } catch {
    // Keep reel timing available if the sound cannot load or decode.
  }
  return { duration: fallbackDuration };
}

function scheduleSound(sound, start) {
  if (!sound?.buffer || audio?.state !== "running") return;
  const source = audio.createBufferSource();
  source.buffer = sound.buffer;
  source.connect(audio.destination);
  source.start(start);
}

stake.addEventListener("click", () => {
  stakeStep = (stakeStep + 1) % 11;
  stakeValue.textContent = formatStake.format(stakeStep / 5);
});

function makeSymbol(symbol) {
  const image = new Image();
  image.src = symbol.src;
  image.alt = symbol.alt;
  return image;
}

// Each set bit represents a poop. Excluding zero excludes the all-scoop row.
function randomRow() {
  if (Math.random() < 0.33) return nearMissRow;
  return otherRows[Math.floor(Math.random() * otherRows.length)];
}

async function spinReel(track, symbol, filler, steps, duration, slowdown) {
  const strip = Array.from({ length: steps - 1 }, filler);
  const landing = makeSymbol(symbol);
  strip.push(landing);
  strip.forEach(image => image.setAttribute("aria-hidden", "true"));
  track.append(...strip);

  const keyframes = [
    { transform: "translateY(0)", offset: 0 },
    { transform: `translateY(-${steps * 100}%)`, offset: 1 },
  ];
  if (slowdown) {
    keyframes.splice(1, 0, {
      transform: `translateY(-${slowdown.startStep * 100}%)`,
      easing: "cubic-bezier(.18,.45,.5,1)",
      offset: slowdown.offset,
    });
  }
  const animation = track.animate(keyframes, {
    duration,
    easing: "linear",
    fill: "forwards",
  });
  await animation.finished;
  landing.removeAttribute("aria-hidden");
  track.replaceChildren(landing);
  animation.cancel();
}

play.addEventListener("click", async () => {
  play.disabled = true;
  stake.disabled = true;
  result.textContent = "";
  const finalRow = randomRow();
  const party = finalRow === nearMissRow;
  // Unlock audio directly from the button press so the second cue can play on phones.
  const audioReady = audio?.resume().catch(() => {});
  const partySound = party ? nearMissSounds[Math.floor(Math.random() * nearMissSounds.length)] : null;
  const [normal, finale] = await Promise.all([normalSound, partySound, audioReady]);
  const secondStop = party ? normal.duration : normal.duration * 0.75;
  const lastStop = normal.duration + (finale?.duration ?? 0);
  const stopTimes = [normal.duration * (party ? 2 / 3 : 0.5), secondStop, lastStop];
  const audioStart = audio?.currentTime ?? 0;
  scheduleSound(normal, audioStart);
  scheduleSound(finale, audioStart + normal.duration / 1000);
  const landingStep = 6;
  const spins = tracks.map((track, index) => {
    const symbol = symbols[(finalRow >> index) & 1];
    const nearMissReel = party && index === 2;
    const slowdown = nearMissReel ? { startStep: landingStep, offset: secondStop / lastStop } : undefined;
    const steps = nearMissReel ? landingStep + 4 : landingStep;
    const firstSymbol = track.firstElementChild.alt === symbols[0].alt ? 1 : 0;
    const filler = (_, step) => makeSymbol(
      symbols[nearMissReel && step >= landingStep - 1 ? 1 : (firstSymbol + step) % 2],
    );
    return spinReel(track, symbol, filler, steps, stopTimes[index], slowdown);
  });

  await Promise.all(spins.slice(0, 2));
  if (party) document.body.classList.add("party");
  await spins[2];
  document.body.classList.remove("party");
  result.textContent = "Ei kauhaa. Parempi pelionnea ensi kerralla";
  play.disabled = false;
  stake.disabled = false;
});
