const start = Date.parse("2026-05-10T22:25:00+03:00");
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
