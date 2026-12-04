// Northstar Polar Operations — interactive demo dashboard
const countdown = document.getElementById("countdown");
const targetDate = new Date("2026-12-25T00:00:00");
const pad = value => String(value).padStart(2, "0");

function updateCountdown() {
  const now = new Date();
  let diff = Math.max(0, targetDate - now);
  const days = Math.floor(diff / 86400000); diff %= 86400000;
  const hours = Math.floor(diff / 3600000); diff %= 3600000;
  const minutes = Math.floor(diff / 60000); diff %= 60000;
  const seconds = Math.floor(diff / 1000);
  countdown.innerHTML = `
    <div><strong>${pad(days)}</strong><small>DAYS</small></div><b>:</b>
    <div><strong>${pad(hours)}</strong><small>HRS</small></div><b>:</b>
    <div><strong>${pad(minutes)}</strong><small>MINS</small></div><b>:</b>
    <div><strong>${pad(seconds)}</strong><small>SECS</small></div>`;
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Sleigh route is intentionally simulated: no live GPS data is connected.
const stops = [
  { name: "North Pole, Arctic", x: 355, y: 92 },
  { name: "Reykjavík, Iceland", x: 145, y: 118 },
  { name: "London, United Kingdom", x: 265, y: 125 },
  { name: "Dubai, UAE", x: 420, y: 165 },
  { name: "Singapore", x: 565, y: 132 },
  { name: "Sydney, Australia", x: 640, y: 210 }
];
const routeButton = document.getElementById("routeButton");
const marker = document.getElementById("sleighMarker");
const locationText = document.getElementById("currentLocation");
const speedText = document.getElementById("speed");
let routeTimer = null;
let stopIndex = 0;

routeButton.addEventListener("click", () => {
  if (routeTimer) {
    clearInterval(routeTimer); routeTimer = null;
    routeButton.textContent = "▶  Resume simulation";
    speedText.textContent = "Paused";
    showToast("Sleigh route paused.");
    return;
  }
  routeButton.textContent = "Ⅱ  Pause simulation";
  speedText.textContent = "18,400 km/h";
  showToast("Sleigh tracking simulation started!");
  routeTimer = setInterval(() => {
    stopIndex = (stopIndex + 1) % stops.length;
    const stop = stops[stopIndex];
    marker.setAttribute("transform", `translate(${stop.x} ${stop.y})`);
    locationText.textContent = stop.name;
  }, 2300);
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

// Readiness checklist: ticking tasks updates the completion score.
const tasks = [...document.querySelectorAll(".task input")];
function updateReadiness() {
  const completed = tasks.filter(task => task.checked).length;
  const percent = Math.round(completed / tasks.length * 100);
  document.querySelector(".readiness-score").innerHTML = `${percent}<span>%</span>`;
  document.querySelector(".readiness-bar div").style.width = `${percent}%`;
  tasks.forEach(input => {
    const row = input.closest(".task");
    row.classList.toggle("done", input.checked);
    const status = row.querySelector("em");
    if (input.checked) { status.textContent = "DONE"; status.className = ""; }
    else { status.textContent = "PENDING"; status.className = "waiting"; }
  });
}
tasks.forEach(task => task.addEventListener("change", updateReadiness));
updateReadiness();

// Gentle falling snow using canvas.
const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
let flakes = [];
function resizeSnow() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  flakes = Array.from({ length: Math.min(90, Math.floor(window.innerWidth / 13)) }, () => ({
    x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
    radius: Math.random() * 1.7 + .4, speed: Math.random() * .7 + .25,
    drift: (Math.random() - .5) * .35
  }));
}
function drawSnow() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.fillStyle = "rgba(235,245,246,.65)";
  flakes.forEach(flake => {
    ctx.beginPath(); ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2); ctx.fill();
    flake.y += flake.speed; flake.x += flake.drift;
    if (flake.y > window.innerHeight + 5) { flake.y = -5; flake.x = Math.random() * window.innerWidth; }
    if (flake.x < -5) flake.x = window.innerWidth + 5;
    if (flake.x > window.innerWidth + 5) flake.x = -5;
  });
  requestAnimationFrame(drawSnow);
}
resizeSnow(); drawSnow();
window.addEventListener("resize", resizeSnow);

document.getElementById("soundToggle").addEventListener("click", () => {
  showToast("Ambient audio isn't enabled in this demo.");
});

// Local-file vinyl player. The user supplies audio they have permission to play.
const audio = document.getElementById("audioPlayer");
const record = document.getElementById("record");
const playPause = document.getElementById("playPause");
const rows = [...document.querySelectorAll(".track-row")];
const filePicker = document.getElementById("singleTrackFile");
let currentTrack = -1;
const objectUrls = new Map();

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
function setTrack(index, autoplay = true) {
  if (index < 0 || index >= rows.length) return;
  const row = rows[index];
  const source = row.dataset.src;
  if (!source) {
    currentTrack = index;
    filePicker.onchange = () => {
      const file = filePicker.files[0];
      if (!file) return;
      if (objectUrls.has(index)) URL.revokeObjectURL(objectUrls.get(index));
      const url = URL.createObjectURL(file);
      objectUrls.set(index, url);
      row.dataset.src = url;
      row.querySelector(".attach-track").textContent = "Replace";
      audio.src = url;
      currentTrack = index;
      updateActiveTrack();
      document.getElementById("nowPlaying").textContent = row.querySelector("strong").textContent;
      if (autoplay) audio.play().catch(() => showToast("Press play to start your selected track."));
    };
    filePicker.click();
    return;
  }
  currentTrack = index;
  audio.src = source;
  updateActiveTrack();
  document.getElementById("nowPlaying").textContent = row.querySelector("strong").textContent;
  if (autoplay) audio.play().catch(() => showToast("Press play to start your selected track."));
}
function updateActiveTrack() {
  rows.forEach((row, index) => row.classList.toggle("active", index === currentTrack));
}
rows.forEach((row, index) => {
  row.querySelector(".attach-track").addEventListener("click", () => setTrack(index, true));
  row.addEventListener("click", event => {
    if (!event.target.closest("button")) setTrack(index, true);
  });
});
document.getElementById("musicFiles").addEventListener("change", event => {
  const files = [...event.target.files];
  let added = 0;
  files.forEach(file => {
    const name = file.name.toLowerCase().replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/g, " ").trim();
    const match = rows.findIndex(row => {
      const title = row.querySelector("strong").textContent.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      return name.includes(title) || title.includes(name);
    });
    if (match >= 0) {
      if (objectUrls.has(match)) URL.revokeObjectURL(objectUrls.get(match));
      const url = URL.createObjectURL(file);
      objectUrls.set(match, url);
      rows[match].dataset.src = url;
      rows[match].querySelector(".attach-track").textContent = "Replace";
      added++;
    }
  });
  if (added) {
    const firstAvailable = rows.findIndex(row => row.dataset.src);
    if (currentTrack < 0 && firstAvailable >= 0) setTrack(firstAvailable, false);
    showToast(`${added} track${added === 1 ? "" : "s"} added to your collection.`);
  } else {
    showToast("No matching playlist titles found. Use Add file beside a track.");
  }
  event.target.value = "";
});
playPause.addEventListener("click", () => {
  if (!audio.src) {
    showToast("Add an audio file to a playlist track first.");
    return;
  }
  if (audio.paused) audio.play().catch(() => showToast("This audio file could not be played."));
  else audio.pause();
});
document.getElementById("prevTrack").addEventListener("click", () => {
  if (currentTrack < 0) return showToast("Choose a track first.");
  for (let step = 1; step <= rows.length; step++) {
    const index = (currentTrack - step + rows.length) % rows.length;
    if (rows[index].dataset.src) return setTrack(index);
  }
  showToast("Add another track to use previous.");
});
document.getElementById("nextTrack").addEventListener("click", () => {
  if (currentTrack < 0) return showToast("Choose a track first.");
  for (let step = 1; step <= rows.length; step++) {
    const index = (currentTrack + step) % rows.length;
    if (rows[index].dataset.src) return setTrack(index);
  }
  showToast("Add another track to use next.");
});
audio.addEventListener("play", () => { playPause.textContent = "Ⅱ"; record.classList.add("playing"); });
audio.addEventListener("pause", () => { playPause.textContent = "▶"; record.classList.remove("playing"); });
audio.addEventListener("ended", () => document.getElementById("nextTrack").click());
audio.addEventListener("timeupdate", () => {
  document.getElementById("elapsed").textContent = formatTime(audio.currentTime);
  document.getElementById("duration").textContent = formatTime(audio.duration);
  document.getElementById("seek").value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
});
document.getElementById("seek").addEventListener("input", event => {
  if (audio.duration) audio.currentTime = Number(event.target.value) / 100 * audio.duration;
});
document.getElementById("volume").addEventListener("input", event => { audio.volume = Number(event.target.value); });
audio.volume = 0.7;
