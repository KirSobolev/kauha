const start = Date.parse("2026-12-09T14:00:00+02:00");
const timer = document.querySelector("#timer");

function updateTimer() {
  const elapsed = Math.max(0, Math.floor((Date.now() - start) / 1000));
  const days = Math.floor(elapsed / 86400);
  const hours = Math.floor(elapsed / 3600) % 24;
  const minutes = Math.floor(elapsed / 60) % 60;
  const seconds = elapsed % 60;

  timer.textContent = `${days} pv ${hours} t ${minutes} min ${seconds} s`;
}

updateTimer();
setInterval(updateTimer, 250);

const clip = document.querySelector(".clip");
const soundToggle = document.querySelector(".sound-toggle");
function setMuted(muted) {
  clip.muted = muted;
  soundToggle.textContent = clip.muted ? "Äänet päälle" : "Äänet pois";
}

clip.play().catch((error) => {
  if (error.name !== "NotAllowedError") return;
  setMuted(true);
  clip.play().catch(() => { clip.controls = true; });
});

soundToggle.addEventListener("click", () => {
  setMuted(!clip.muted);
  if (clip.paused) clip.play().catch(() => { clip.controls = true; });
});
