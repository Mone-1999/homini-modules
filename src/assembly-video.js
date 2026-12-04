const videoPath = "./public/homini/assembly.mp4";
const posterPath = "./public/homini/assembly-cover.jpg";

export const assemblyButton = `
  <button class="assembly-trigger" id="assembly-video-open" type="button"
    aria-haspopup="dialog" aria-controls="assembly-player">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 5.5v13L19 12 8 5.5Z"/>
    </svg>
    Смотреть сборку <span>· 10 сек</span>
  </button>
`;

export const assemblyDialog = `
  <dialog class="assembly-dialog" id="assembly-player" aria-labelledby="assembly-player-title">
    <div class="assembly-player-header">
      <div>
        <h2 id="assembly-player-title">Сборка каркаса</h2>
        <p>3D-визуализация · 10 секунд</p>
      </div>
      <button class="assembly-close" type="button" aria-label="Закрыть видео" autofocus>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18"/>
        </svg>
      </button>
    </div>
    <video class="assembly-video" controls playsinline preload="none"
      width="1280" height="720" src="${videoPath}" aria-label="3D-сборка модуля HÖMINI">
      <a href="${videoPath}">Скачать видео в MP4</a>
    </video>
    <p class="assembly-video-error" role="status" hidden>
      Не удалось воспроизвести видео. <a href="${videoPath}" download>Скачать MP4</a>
    </p>
  </dialog>
`;

export function bindAssemblyVideo() {
  const trigger = document.querySelector("#assembly-video-open");
  const dialog = document.querySelector("#assembly-player");
  const video = dialog.querySelector("video");
  const notice = dialog.querySelector(".assembly-video-error");
  let pressedBackdrop = false;

  trigger.addEventListener("click", () => {
    if (dialog.open) return;
    notice.hidden = !video.error;
    video.poster = posterPath;
    dialog.showModal();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.play().catch(() => {
        notice.hidden = !video.error;
      });
    }
  });

  dialog.querySelector(".assembly-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("pointerdown", (event) => {
    pressedBackdrop = event.target === dialog;
  });
  dialog.addEventListener("click", (event) => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
    pressedBackdrop = false;
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    video.pause();
    if (video.readyState > 0) video.currentTime = 0;
    trigger.focus({ preventScroll: true });
  });
  video.addEventListener("error", () => {
    notice.hidden = false;
  });
}
