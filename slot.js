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
let stakeStep = 0;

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
  return 1 + Math.floor(Math.random() * 7);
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
  const party = finalRow === 0b100;
  const secondStop = 2700;
  const lastStop = party ? 6500 : 3600;
  const stopTimes = [1800, secondStop, lastStop];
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
