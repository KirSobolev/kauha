const symbols = [
  { src: "./kauha.jpg", alt: "Kauha" },
  { src: "./poop.jpeg", alt: "Kakka" },
];
const tracks = [...document.querySelectorAll(".reel-track")];
const play = document.querySelector(".play");
const result = document.querySelector("#result");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function makeSymbol(row, index) {
  const symbol = symbols[(row >> index) & 1];
  const image = new Image();
  image.src = symbol.src;
  image.alt = symbol.alt;
  return image;
}

// Each set bit represents a poop. Excluding zero excludes the all-scoop row.
function randomRow() {
  return 1 + Math.floor(Math.random() * 7);
}

play.addEventListener("click", async () => {
  play.disabled = true;
  result.textContent = "";
  const finalRow = randomRow();

  const rounds = reducedMotion.matches
    ? [{ active: 3, duration: 450, final: true }]
    : [
        { active: 3, duration: 420 },
        { active: 3, duration: 240 },
        { active: 3, duration: 190 },
        { active: 3, duration: 270, settle: true },
        { active: 2, duration: 330, settle: true },
        { active: 1, duration: 420, settle: true },
      ];
  let locked = 0;
  for (const { active, duration, settle, final } of rounds) {
    if (settle) locked |= 1 << (3 - active);
    // Retain stopped symbols and keep at least one poop in every row.
    const row = final ? finalRow : ((randomRow() & ~locked) | (finalRow & locked)) || finalRow;
    await Promise.all(tracks.slice(3 - active).map(async (track, offset) => {
      const next = makeSymbol(row, 3 - active + offset);
      next.setAttribute("aria-hidden", "true");
      track.append(next);
      const animation = track.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
        { duration, easing: "ease-in-out", fill: "forwards" },
      );
      await animation.finished;
      next.removeAttribute("aria-hidden");
      track.replaceChildren(next);
      animation.cancel();
    }));
  }

  result.textContent = "Ei kauhaa. Parempi pelionnea ensi kerralla";
  play.disabled = false;
});
