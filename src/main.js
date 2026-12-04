import { assemblyButton, assemblyDialog, bindAssemblyVideo } from "./assembly-video.js?v=10";
import { contactEmail } from "./config.js";
import { bindValidation } from "./validation.js";

document.querySelector("[data-assembly-button]").innerHTML = assemblyButton;
document.querySelector("[data-assembly-dialog]").innerHTML = assemblyDialog;
bindAssemblyVideo();

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window && "animate" in Element.prototype) {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduceMotion.matches) continue;

      if (target.id === "materials-title") {
        target.animate([{ opacity: 0.72 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
        continue;
      }


      target.animate(
        [{ opacity: 0.15, transform: "translateY(18px)", filter: "blur(4px)" }, { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" }],
        { duration: 640, easing: "cubic-bezier(.22, 1, .36, 1)" },
      );
    }
  }, { threshold: 0.18 });

  document.querySelectorAll("main :is(h1, h2, h3), footer h2").forEach((heading) => {
    observer.observe(heading);
  });
}

document.querySelectorAll("[data-marquee]").forEach((marquee) => {
  const track = marquee.querySelector(".marquee-track");
  const duplicate = track.firstElementChild.cloneNode(true);
  duplicate.setAttribute("aria-hidden", "true");
  track.append(duplicate);
  marquee.classList.add("is-moving");
});

const wordmark = document.querySelector(".hero-wordmark");
let scrollFrame;

function updateWordmark() {
  const offset = Math.min(290, Math.max(0, window.scrollY)) * -1.08;
  wordmark.style.setProperty("--wordmark-offset", reduceMotion.matches ? "0px" : `${offset}px`);
  scrollFrame = undefined;
}

window.addEventListener("scroll", () => {
  scrollFrame ??= requestAnimationFrame(updateWordmark);
}, { passive: true });
reduceMotion.addEventListener("change", updateWordmark);
updateWordmark();

const menuTrigger = document.querySelector(".menu-button");
const menu = document.querySelector("#mobile-menu");
const desktop = matchMedia("(min-width: 861px)");
let menuTimer;
let openingFrame;
let pendingHash;
let menuClosing = false;

function finishMenuClose() {
  clearTimeout(menuTimer);
  cancelAnimationFrame(openingFrame);
  menu.classList.remove("is-entered");
  menuClosing = false;
  menu.close();
}

function closeMenu(hash) {
  if (!menu.open || menuClosing) return;
  pendingHash = hash;
  if (reduceMotion.matches || desktop.matches || !menu.classList.contains("is-entered")) {
    finishMenuClose();
    return;
  }
  menuClosing = true;
  menu.classList.remove("is-entered");
  menuTimer = setTimeout(finishMenuClose, 280);
}

menuTrigger.setAttribute("aria-expanded", "false");
menuTrigger.addEventListener("click", () => {
  pendingHash = undefined;
  menu.showModal();
  menuTrigger.setAttribute("aria-expanded", "true");
  if (reduceMotion.matches) {
    menu.classList.add("is-entered");
    return;
  }
  // Resolve the closed position before transitioning into the open position.
  menu.getBoundingClientRect();
  openingFrame = requestAnimationFrame(() => menu.classList.add("is-entered"));
});
menu.querySelector(".close-menu").addEventListener("click", () => closeMenu());
menu.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener("transitionend", (event) => {
  if (menuClosing && event.target === menu && event.propertyName === "clip-path") finishMenuClose();
});
menu.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  closeMenu(link.hash);
});
menu.addEventListener("close", () => {
  menuTrigger.setAttribute("aria-expanded", "false");
  if (pendingHash) {
    const target = document.querySelector(pendingHash);
    if (location.hash === pendingHash) target?.scrollIntoView();
    else location.hash = pendingHash;
    if (target && target !== document.documentElement) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  } else if (!desktop.matches) {
    menuTrigger.focus({ preventScroll: true });
  }
});
desktop.addEventListener("change", () => {
  if (desktop.matches && menu.open) finishMenuClose();
});

function openLinkedDetails() {
  const id = location.hash.slice(1);
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener("hashchange", openLinkedDetails);
openLinkedDetails();

const materials = document.querySelector("#materials");
const materialStage = materials.querySelector(".material-stage");
const materialHeader = document.querySelector(".site-header");
const track = materials.querySelector(".material-track");
const cards = [...track.children];
const prev = materials.querySelector("[data-material-prev]");
const next = materials.querySelector("[data-material-next]");
let materialRun = 0;
let materialPinTop = 0;
let materialFrame;

function materialOverflow() {
  return track.scrollWidth - track.clientWidth;
}

function updateMaterialControls() {
  prev.disabled = track.scrollLeft < 2;
  next.disabled = track.scrollLeft >= materialOverflow() - 2;
}

function materialStart() {
  return window.scrollY + materials.getBoundingClientRect().top - materialPinTop;
}

function syncMaterialTrack() {
  materialFrame = undefined;
  if (!materialRun) return;

  const progress = Math.max(0, Math.min(1, (window.scrollY - materialStart()) / materialRun));
  track.scrollLeft = progress * materialOverflow();
}

function measureMaterialRun() {
  const availableHeight = window.innerHeight - materialHeader.offsetHeight;
  const overflow = materialOverflow();
  const linked = !reduceMotion.matches && overflow > 2 && track.offsetHeight <= availableHeight;
  materialRun = linked ? Math.ceil(overflow * 0.85) : 0;
  materials.classList.toggle("is-scroll-linked", linked);
  materials.style.setProperty("--material-run", `${materialRun}px`);
  if (linked) {
    materialPinTop = Math.min(materialHeader.offsetHeight, window.innerHeight - materialStage.offsetHeight);
    materials.style.setProperty("--material-pin-top", `${materialPinTop}px`);
    syncMaterialTrack();
  }
  updateMaterialControls();
}

function materialOffset(card) {
  return Math.min(card.offsetLeft - cards[0].offsetLeft, materialOverflow());
}

function goToMaterial(card) {
  const left = materialOffset(card);
  if (materialRun) {
    window.scrollTo({ top: materialStart() + left * materialRun / materialOverflow(), behavior: "smooth" });
  } else {
    track.scrollTo({ left, behavior: reduceMotion.matches ? "instant" : "smooth" });
  }
}

function stepMaterial(direction) {
  const orderedCards = direction > 0 ? cards : [...cards].reverse();
  const target = orderedCards.find((card) => direction * (materialOffset(card) - track.scrollLeft) > 2);
  if (target) goToMaterial(target);
}

track.addEventListener("scroll", updateMaterialControls, { passive: true });
window.addEventListener("scroll", () => {
  if (materialRun && materialFrame === undefined) materialFrame = requestAnimationFrame(syncMaterialTrack);
}, { passive: true });
window.addEventListener("resize", measureMaterialRun, { passive: true });
reduceMotion.addEventListener("change", measureMaterialRun);
if ("ResizeObserver" in window) {
  const materialSize = new ResizeObserver(measureMaterialRun);
  materialSize.observe(materialStage);
  materialSize.observe(track);
}
prev.addEventListener("click", () => stepMaterial(-1));
next.addEventListener("click", () => stepMaterial(1));
track.addEventListener("keydown", (event) => {
  if (!materialRun || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  stepMaterial(event.key === "ArrowRight" ? 1 : -1);
});
document.querySelectorAll("[data-material]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (materialRun) {
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    }
    goToMaterial(cards[Number(link.dataset.material)]);
  });
});
measureMaterialRun();

const form = document.querySelector("#quote-form");
const model = form.elements.model;
const validation = bindValidation(form);
const status = form.querySelector(".form-status");
const draftActions = form.querySelector(".draft-actions");
const draftLink = form.querySelector("[data-draft-link]");
let draft;

document.querySelectorAll("[data-model]").forEach((link) => {
  link.addEventListener("click", () => {
    model.value = link.dataset.model;
    model.dispatchEvent(new Event("change", { bubbles: true }));
  });
});
document.querySelectorAll("[data-contact-email]").forEach((link) => {
  link.href = `mailto:${contactEmail}`;
  if (!link.textContent.trim()) link.textContent = contactEmail;
});

function resetDraft() {
  draft = undefined;
  draftActions.hidden = true;
  status.textContent = "";
}

form.addEventListener("input", resetDraft);
form.addEventListener("change", resetDraft);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validation.validateAll()) return;

  const values = new FormData(form);
  const field = (name) => String(values.get(name) ?? "").trim();
  const subject = "HÖMINI · расчёт комплекта";
  draft = [
    "Здравствуйте! Прошу рассчитать комплект HÖMINI и доставку.",
    "",
    `Имя: ${field("name")}`,
    `Электронная почта: ${field("email")}`,
    `Модель: ${model.selectedOptions[0].textContent}`,
    `Регион: ${field("region")}`,
    `Цвет: ${field("color") || "уточнить"}`,
  ].join("\r\n");
  draftLink.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;
  draftActions.hidden = false;
  status.textContent = "Черновик готов. Если почтовое приложение не открылось, скопируйте заявку и отправьте её по адресу " + contactEmail + ".";
  draftLink.click();
});
form.querySelector("[data-copy-draft]").addEventListener("click", async () => {
  if (!draft) return;
  try {
    await navigator.clipboard.writeText(draft);
    status.textContent = "Заявка скопирована. Отправьте её по адресу " + contactEmail + ".";
  } catch {
    const selected = document.createElement("textarea");
    selected.value = draft;
    selected.readOnly = true;
    selected.setAttribute("aria-label", "Текст заявки для копирования");
    status.replaceChildren(selected);
    selected.focus();
    selected.select();
  }
});

