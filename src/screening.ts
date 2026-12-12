export function mountScreening(root: HTMLElement) {
  const deck = root.querySelector<HTMLElement>('.screen-deck')!;
  const slides = [...deck.querySelectorAll<HTMLElement>('.screen-slide')];
  const output = root.querySelector('output')!;
  const back = root.querySelector<HTMLButtonElement>('[data-screen-step="-1"]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-screen-step="1"]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-toggle-play]');
  const sound = root.querySelector<HTMLButtonElement>('[data-screen-sound]');
  const jump = root.querySelector<HTMLButtonElement>('[data-screen-jump]');
  const liveButton = root.querySelector<HTMLButtonElement>('[data-screen-live]');
  const live = root.querySelector<HTMLDialogElement>('[data-screen-live-dialog]');
  const liveFrame = live?.querySelector<HTMLElement>('[data-live-frame]');
  const liveSound = live?.querySelector<HTMLButtonElement>('[data-live-sound]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let inView = false;
  let muted = true;
  let manualPlay = false;
  let player: HTMLVideoElement | null = null;
  let pendingPlay: HTMLVideoElement | null = null;
  let autoplayBlocked: HTMLVideoElement | null = null;
  let touching = false;
  let switching: ReturnType<typeof setTimeout> | undefined;
  const userPaused = new WeakSet<HTMLVideoElement>();

  function renderPlayback() {
    if (!toggle) return;
    toggle.hidden = player === null;
    const playing = player !== null && !player.paused;
    toggle.textContent = playing ? '暂停' : '播放';
    toggle.setAttribute('aria-label', playing ? '暂停画面' : '播放画面');
  }

  function renderSound() {
    if (!sound) return;
    const silent = muted || (autoplayBlocked !== null && autoplayBlocked === player);
    sound.textContent = silent ? '静音' : '有声';
    sound.setAttribute('aria-label', silent ? '静音中，开启声音' : '有声播放中，关闭声音');
    sound.setAttribute('aria-pressed', String(!silent));
  }

  function startPlayback(video: HTMLVideoElement) {
    pendingPlay = video;
    void video.play().catch((error: DOMException) => {
      if (player !== video || error.name !== 'NotAllowedError' || video.muted) return;
      autoplayBlocked = video;
      video.muted = true;
      renderSound();
      return video.play().catch(() => {});
    }).finally(() => {
      if (pendingPlay === video) pendingPlay = null;
      if (player === video) renderPlayback();
    });
  }

  function syncPlayback() {
    const candidate = slides[current]?.querySelector<HTMLVideoElement>('video') ?? null;
    const target = inView && !document.hidden && !live?.open ? candidate : null;
    if (target !== player) {
      if (!target) manualPlay = false;
      if (player) {
        if (player.closest('[data-sound-sample]')) {
          userPaused.delete(player);
        }
        player.pause();
        player.classList.remove('visible');
        player.removeAttribute('src');
        player.load();
      }
      player = target;
      pendingPlay = null;
      autoplayBlocked = null;
    }
    if (player) {
      player.muted = muted || autoplayBlocked === player;
      if (!player.ended && !userPaused.has(player) && (!reduced.matches || manualPlay)) {
        if (!player.hasAttribute('src')) player.src = player.dataset.posterSrc!;
        if (player.paused && pendingPlay !== player) startPlayback(player);
      } else {
        player.pause();
      }
    }
    renderSound();
    renderPlayback();
  }

  function selectNearest() {
    const index = deck.clientWidth ? Math.round(deck.scrollLeft / deck.clientWidth) : 0;
    const selected = Math.max(0, Math.min(slides.length - 1, index));
    if (selected !== current) {
      const previous = slides[current];
      if (previous.contains(document.activeElement)) deck.focus({ preventScroll: true });
      current = selected;
      manualPlay = false;
    }
    if (liveButton) liveButton.hidden = current !== Number(liveButton.dataset.screenPage);
    output.value = `${current + 1} / ${slides.length}`;
    back.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    slides.forEach((slide, index) => {
      slide.inert = index !== current;
      slide.querySelector('article')?.classList.toggle('in-view', index === current && inView && !document.hidden);
    });
    syncPlayback();
  }

  function go(index: number, instant = false) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    deck.scrollTo({ left: clamped * deck.clientWidth, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
  }

  slides.forEach((slide, index) => {
    const video = slide.querySelector<HTMLVideoElement>('video');
    if (!video) return;
    const error = slide.querySelector<HTMLElement>('.screen-error')!;
    video.addEventListener('playing', () => {
      if (player !== video) return;
      video.classList.add('visible');
      error.hidden = true;
      renderPlayback();
    });
    video.addEventListener('pause', () => { if (current === index) renderPlayback(); });
    if (slide.hasAttribute('data-sound-sample')) video.loop = false;
    video.addEventListener('ended', () => {
      if (player === video) renderPlayback();
    });
    video.addEventListener('error', () => {
      if (player !== video || !video.hasAttribute('src')) return;
      video.classList.remove('visible');
      error.hidden = false;
    });
  });

  toggle?.addEventListener('click', () => {
    const video = player;
    if (!video) return;
    if (!video.paused) {
      userPaused.add(video);
    } else {
      userPaused.delete(video);
      manualPlay = true;
      if (video.ended) video.currentTime = 0;
      if (video.error) {
        video.removeAttribute('src');
        video.load();
      }
    }
    syncPlayback();
  });

  jump?.addEventListener('click', () => go(Number(jump.dataset.screenJump), true));
  let liveMuted = true;
  function loadLivePerformance() {
    if (!live?.dataset.embed || !liveFrame || !liveSound) return;
    const source = new URL(live.dataset.embed);
    source.searchParams.set('muted', liveMuted ? '1' : '0');
    const frame = document.createElement('iframe');
    frame.title = '王力宏《火力全开》现场官摄';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.src = source.href;
    liveFrame.replaceChildren(frame);
    liveSound.textContent = liveMuted ? '开声重播' : '静音重播';
  }

  liveButton?.addEventListener('click', () => {
    if (!live) return;
    liveMuted = true;
    live.showModal();
    syncPlayback();
    loadLivePerformance();
  });
  liveSound?.addEventListener('click', () => {
    liveMuted = !liveMuted;
    loadLivePerformance();
  });
  live?.querySelectorAll<HTMLButtonElement>('[data-live-step]').forEach(button => {
    button.addEventListener('click', () => {
      liveFrame?.replaceChildren();
      live.close();
      go(current + Number(button.dataset.liveStep), true);
    });
  });
  live?.addEventListener('close', () => {
    liveFrame?.replaceChildren();
    syncPlayback();
  });
  back.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  sound?.addEventListener('click', () => {
    muted = autoplayBlocked === player && player !== null ? false : !muted;
    autoplayBlocked = null;
    syncPlayback();
  });
  root.addEventListener('keydown', event => {
    const offsets: Record<string, number> = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
    if (live?.open || !(event.key in offsets)) return;
    event.preventDefault();
    go(offsets[event.key]);
  });
  function settleScroll() {
    clearTimeout(switching);
    if (!touching) switching = setTimeout(selectNearest, 120);
  }
  deck.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) {
    deck.addEventListener(type, event => {
      touching = (event as TouchEvent).touches.length > 0;
      settleScroll();
    }, { passive: true });
  }
  deck.addEventListener('scroll', () => {
    if (deck.clientWidth && Math.abs(deck.scrollLeft / deck.clientWidth - current) > 0.1) {
      player?.pause();
    }
    settleScroll();
  }, { passive: true });
  deck.addEventListener('scrollend', () => {
    clearTimeout(switching);
    if (!touching) selectNearest();
  });
  new ResizeObserver(() => {
    deck.scrollTo({ left: current * deck.clientWidth, behavior: 'instant' });
    selectNearest();
  }).observe(deck);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.55;
    selectNearest();
  }, { threshold: 0.55 }).observe(root.querySelector('.screen-frame')!);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live?.open) {
      liveFrame?.replaceChildren();
      live.close();
    }
    selectNearest();
  });
  reduced.addEventListener('change', () => {
    manualPlay = false;
    selectNearest();
  });
  selectNearest();
}
