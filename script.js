const frames = [...document.querySelectorAll(".frame")];
const scenes = [...document.querySelectorAll(".scene-copy")];
const progressBar = document.querySelector(".progress-track span");
const stage = document.querySelector(".film-stage");
const aerialLines = document.querySelector(".linework-aerial");
const buildLines = document.querySelector(".linework-build");
const chapterItems = [...document.querySelectorAll(".chapter-rail span")];
const buildItems = [...document.querySelectorAll(".build-strip span")];
const altitude = document.querySelector("[data-altitude]");
const sequence = document.querySelector("[data-sequence]");
const phase = document.querySelector("[data-phase]");
const film = document.querySelector(".film");

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smoothstep = (value) => value * value * (3 - 2 * value);
const range = (progress, start, end) => smoothstep(clamp((progress - start) / (end - start)));
const frameSources = [
  "assets/resort-aerial.png",
  "assets/resort-approach.png",
  "assets/resort-construction.png",
  "assets/resort-finished.png",
  "assets/resort-entrance-close.png",
  "assets/resort-villa-deck.png",
  "assets/resort-spa-court.png",
];
let targetProgress = 0;
let renderedProgress = 0;
let ticking = false;

frameSources.forEach((source) => {
  const image = new Image();
  image.decoding = "async";
  image.src = source;
});

function measureProgress() {
  const rect = film.getBoundingClientRect();
  const maxScroll = rect.height - window.innerHeight;
  targetProgress = clamp(-rect.top / maxScroll);
}

function renderFilm(progress) {

  const stops = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 1];
  const opacities = frames.map(() => 0);
  const nextStopIndex = stops.findIndex((stop) => progress < stop);
  const activeIndex = nextStopIndex === -1 ? stops.length - 2 : Math.max(0, nextStopIndex - 1);
  const nextIndex = Math.min(frames.length - 1, activeIndex + 1);
  const blend = range(progress, stops[activeIndex], stops[nextIndex]);
  opacities[activeIndex] = 1 - blend;
  opacities[nextIndex] = blend;

  frames.forEach((frame, index) => {
    const local = range(progress, Math.max(0, stops[index] - 0.08), Math.min(1, stops[index] + 0.16));
    const zoomDepth = index >= 4 ? 0.058 : 0.038;
    const pulse = Math.sin(local * Math.PI) * (index >= 4 ? 0.018 : 0.012);
    const pan = (index % 2 === 0 ? -1 : 1) * local * 0.58;
    frame.style.opacity = opacities[index].toFixed(3);
    frame.style.transform = `translate3d(${pan}vw, ${local * -0.78}vh, 0) scale(${1 + local * zoomDepth + pulse})`;
  });

  scenes.forEach((scene, index) => {
    const start = index === 0 ? 0 : stops[index] - 0.03;
    const end = index === scenes.length - 1 ? 1 : stops[index + 1] - 0.04;
    scene.classList.toggle("is-visible", progress >= start && progress < end);
  });

  const lineAerialOpacity = Math.min(range(progress, 0.11, 0.2), 1 - range(progress, 0.24, 0.32)) * 0.22;
  const lineBuildOpacity = Math.min(range(progress, 0.31, 0.38), 1 - range(progress, 0.43, 0.52)) * 0.18;
  aerialLines.style.setProperty("--line-opacity", lineAerialOpacity.toFixed(3));
  buildLines.style.setProperty("--line-opacity", lineBuildOpacity.toFixed(3));

  const terrainOpacity = Math.min(range(progress, 0.1, 0.18), 1 - range(progress, 0.25, 0.34)) * 0.28;
  const hotspotOpacity = Math.min(range(progress, 0.14, 0.24), 1 - range(progress, 0.38, 0.48)) * 0.62;
  const scanOpacity = Math.min(range(progress, 0.09, 0.16), 1 - range(progress, 0.25, 0.34)) * 0.22;
  const buildStripOpacity = Math.min(range(progress, 0.3, 0.36), 1 - range(progress, 0.5, 0.58));
  const letterbox = Math.sin(progress * Math.PI) * 10;
  stage.style.setProperty("--terrain-opacity", terrainOpacity.toFixed(3));
  stage.style.setProperty("--hotspot-opacity", hotspotOpacity.toFixed(3));
  stage.style.setProperty("--scan-opacity", scanOpacity.toFixed(3));
  stage.style.setProperty("--scan-y", `${22 + range(progress, 0.12, 0.48) * 56}%`);
  stage.style.setProperty("--pin-float", `${Math.sin(progress * Math.PI * 4) * 7}px`);
  stage.style.setProperty("--build-strip-opacity", buildStripOpacity.toFixed(3));
  stage.style.setProperty("--letterbox", `${letterbox.toFixed(1)}px`);
  stage.style.setProperty("--hud-opacity", progress > 0.92 ? "0.38" : "0.92");
  stage.style.setProperty("--lens-x", `${52 + Math.sin(progress * Math.PI * 2) * 10}%`);
  stage.style.setProperty("--lens-y", `${48 + Math.cos(progress * Math.PI * 2) * 7}%`);
  stage.style.setProperty("--lens-opacity", (0.04 + Math.sin(progress * Math.PI) * 0.05).toFixed(3));

  const chapter = Math.min(5, Math.floor(progress / (1 / 6)));
  chapterItems.forEach((item, index) => {
    item.classList.toggle("is-active", index === chapter);
    const fill = clamp((progress - index * (1 / 6)) / (1 / 6)) * 100;
    item.style.setProperty("--chapter-fill", `${fill}%`);
  });

  const buildStep = progress < 0.34 ? 0 : progress < 0.4 ? 1 : progress < 0.46 ? 2 : 3;
  buildItems.forEach((item, index) => item.classList.toggle("is-active", index <= buildStep));

  altitude.textContent = `${Math.round(520 - progress * 455)} m`;
  sequence.textContent = ["Masterplan", "Canopy road", "Construction", "Clubhouse", "Villa deck", "Forest spa"][chapter];
  phase.textContent = ["Estate survey", "Arrival glide", "Timber frame", "Guest-ready", "Private stay", "Wellness court"][chapter];

  stage.style.setProperty("--progress", progress.toFixed(3));
  stage.style.setProperty("--mist-opacity", (0.035 + Math.sin(progress * Math.PI) * 0.06).toFixed(3));
  stage.style.setProperty("--mist-x", `${(progress - 0.5) * 18}vw`);
  stage.style.setProperty("--mist-y", `${Math.sin(progress * Math.PI * 2) * 3}vh`);
  progressBar.style.height = `${progress * 100}%`;
}

function animateFilm() {
  const delta = targetProgress - renderedProgress;
  renderedProgress += delta * 0.16;
  if (Math.abs(delta) < 0.0005) renderedProgress = targetProgress;
  renderFilm(renderedProgress);
  if (renderedProgress !== targetProgress) {
    requestAnimationFrame(animateFilm);
    return;
  }
  ticking = false;
}

function updateFilm() {
  measureProgress();
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(animateFilm);
  }
}

function sectionTopFor(target) {
  const headerHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
  return target.getBoundingClientRect().top + window.scrollY - headerHeight;
}

document.querySelectorAll('.site-header nav a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    history.pushState(null, "", link.getAttribute("href"));
    window.scrollTo({ top: sectionTopFor(target), behavior: "auto" });
    measureProgress();
    renderedProgress = targetProgress;
    renderFilm(renderedProgress);
  });
});

window.addEventListener("scroll", updateFilm, { passive: true });
window.addEventListener("resize", updateFilm);
measureProgress();
renderFilm(targetProgress);
