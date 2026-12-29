const slides = Array.from(document.querySelectorAll('.slide'));
const navBtns = Array.from(document.querySelectorAll('.nav-btn'));
const dotsContainer = document.getElementById('dots');
const counter = document.getElementById('counter');
const progressFill = document.getElementById('progressFill');
const swipeHint = document.getElementById('swipeHint');

let current = 0;
let suppressNextClick = false;
let slideAnimTimer = null;

// Crear puntos indicadores
slides.forEach((_, idx) => {
  const dot = document.createElement('button');
  dot.className = 'dot' + (idx === 0 ? ' active' : '');
  dot.setAttribute('aria-label', `Ir a la sección ${idx + 1}`);
  dot.addEventListener('click', () => goTo(idx));
  dotsContainer.appendChild(dot);
});

const dots = Array.from(document.querySelectorAll('.dot'));

function quietHint() {
  if (swipeHint) swipeHint.classList.add('is-quiet');
}

function syncNavigationUI() {
  navBtns.forEach((b, i) => {
    const isActive = i === current;
    b.classList.toggle('active', isActive);
    if (isActive) {
      b.setAttribute('aria-current', 'page');
    } else {
      b.removeAttribute('aria-current');
    }
  });
  dots.forEach((d, i) => d.classList.toggle('active', i === current));

  counter.textContent = `${current + 1} / ${slides.length}`;
  if (progressFill) {
    progressFill.style.width = `${((current + 1) / slides.length) * 100}%`;
  }
  if (current > 0) quietHint();
}

function goTo(index) {
  if (index < 0 || index >= slides.length) return;
  if (index === current) {
    slides[current].classList.add('active');
    syncNavigationUI();
    return;
  }

  const prevSlide = slides[current];
  const nextSlide = slides[index];
  current = index;

  clearTimeout(slideAnimTimer);
  slides.forEach((s) => {
    s.classList.remove('active', 'is-entering', 'is-leaving');
  });

  if (prevSlide && prevSlide !== nextSlide) {
    prevSlide.classList.add('is-leaving');
    slideAnimTimer = setTimeout(() => {
      prevSlide.classList.remove('is-leaving');
    }, 250);
  }

  nextSlide.classList.add('active', 'is-entering');
  nextSlide.addEventListener('animationend', () => {
    nextSlide.classList.remove('is-entering');
  }, { once: true });

  syncNavigationUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (current === 3) {
    requestAnimationFrame(updateCarousel);
  }
}

// Botones y elementos con data-go
document.querySelectorAll('[data-go]').forEach((el) => {
  el.addEventListener('click', () => {
    if (suppressNextClick) return;
    const target = Number(el.getAttribute('data-go'));
    goTo(target);
  });
  if (el.getAttribute('role') === 'button') {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goTo(Number(el.getAttribute('data-go')));
      }
    });
  }
});

// Evitar clics accidentales tras arrastrar con el ratón
document.addEventListener('click', (e) => {
  if (!suppressNextClick) return;
  e.preventDefault();
  e.stopPropagation();
  suppressNextClick = false;
}, true);

// Navegación con flechas del teclado
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  if (e.key === 'ArrowRight') goTo(current + 1);
  if (e.key === 'ArrowLeft') goTo(current - 1);
});

// Pestañas (Entornos / Colectivos)
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-tab');
    const panel = document.getElementById(`tab-${target}`);
    if (!panel) return;
    tabBtns.forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    tabPanels.forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    panel.classList.add('active');
  });
});

// Carrusel de 5 áreas
const carTrack = document.getElementById('carTrack');
const carViewport = document.getElementById('carViewport');
const carPrev = document.getElementById('carPrev');
const carNext = document.getElementById('carNext');
const carStatus = document.getElementById('carStatus');
let carIndex = 0;

function updateCarousel() {
  const cards = document.querySelectorAll('.car-card');
  if (!cards.length || !carTrack) return;
  const isMobile = window.innerWidth <= 900;
  const visible = isMobile ? 1 : 3;
  const maxIndex = Math.max(0, cards.length - visible);
  carIndex = Math.max(0, Math.min(carIndex, maxIndex));

  const cardWidth = cards[0].offsetWidth + 18;
  carTrack.style.transform = `translateX(-${carIndex * cardWidth}px)`;

  if (carPrev) carPrev.disabled = carIndex === 0;
  if (carNext) carNext.disabled = carIndex >= maxIndex;
  if (carStatus) {
    const start = carIndex + 1;
    const end = Math.min(carIndex + visible, cards.length);
    carStatus.textContent = isMobile
      ? `Área ${start} de ${cards.length}`
      : `Mostrando áreas ${start}–${end} de ${cards.length}`;
  }
}

if (carPrev) {
  carPrev.addEventListener('click', () => {
    carIndex--;
    updateCarousel();
  });
}

if (carNext) {
  carNext.addEventListener('click', () => {
    carIndex++;
    updateCarousel();
  });
}

// Soporte táctil y arrastre con ratón en el carrusel
let carTouchStartX = 0;
let carMouseDown = false;
let carStartX = 0;
let carDragged = false;

if (carViewport) {
  carViewport.addEventListener('touchstart', (e) => {
    carTouchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  carViewport.addEventListener('touchend', (e) => {
    const diff = carTouchStartX - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 40) {
      carIndex += diff > 0 ? 1 : -1;
      updateCarousel();
      quietHint();
    }
  }, { passive: true });

  carViewport.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    carMouseDown = true;
    carDragged = false;
    carStartX = e.clientX;
    carViewport.classList.add('is-dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!carMouseDown) return;
    if (Math.abs(e.clientX - carStartX) > 10) carDragged = true;
  });

  window.addEventListener('mouseup', (e) => {
    if (!carMouseDown) return;
    carMouseDown = false;
    carViewport.classList.remove('is-dragging');
    const diff = carStartX - e.clientX;
    if (carDragged && Math.abs(diff) > 50) {
      suppressNextClick = true;
      carIndex += diff > 0 ? 1 : -1;
      updateCarousel();
      quietHint();
    }
  });
}

// Deslizar (móvil) y arrastrar (PC) para cambiar de diapositiva
const deckEl = document.getElementById('deck');
let deckTouchStartX = 0;
let deckTouchStartY = 0;
let ignoreDeckSwipe = false;

let deckMouseDown = false;
let deckStartX = 0;
let deckStartY = 0;
let ignoreDeckDrag = false;

if (deckEl) {
  deckEl.addEventListener('touchstart', (e) => {
    ignoreDeckSwipe = Boolean(e.target.closest('#contactExpanders, .car-viewport, details, summary, a, button'));
    const touch = e.changedTouches[0];
    deckTouchStartX = touch.screenX;
    deckTouchStartY = touch.screenY;
  }, { passive: true });

  deckEl.addEventListener('touchend', (e) => {
    if (ignoreDeckSwipe) return;
    const touch = e.changedTouches[0];
    const dx = deckTouchStartX - touch.screenX;
    const dy = deckTouchStartY - touch.screenY;

    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) goTo(current + 1);
      else goTo(current - 1);
    }
  }, { passive: true });

  deckEl.addEventListener('mousedown', (e) => {
    ignoreDeckDrag = Boolean(e.target.closest('#contactExpanders, .car-viewport, details, summary, a, button, input, textarea'));
    if (ignoreDeckDrag || e.button !== 0) return;
    deckMouseDown = true;
    deckStartX = e.clientX;
    deckStartY = e.clientY;
    deckEl.classList.add('is-dragging');
  });

  window.addEventListener('mouseup', (e) => {
    if (!deckMouseDown) return;
    deckMouseDown = false;
    deckEl.classList.remove('is-dragging');
    const dx = deckStartX - e.clientX;
    const dy = deckStartY - e.clientY;

    if (Math.abs(dx) > 95 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      suppressNextClick = true;
      if (dx > 0) goTo(current + 1);
      else goTo(current - 1);
    }
  });
}

// Desplegables excluyentes con animación bidireccional (Slide 7)
const contactTriggers = Array.from(document.querySelectorAll('#contactExpanders .contact-trigger'));

function setPanelState(btn, open) {
  const panelId = btn.getAttribute('data-panel');
  const panel = panelId ? document.getElementById(panelId) : null;
  if (!panel) return;

  panel.classList.toggle('is-open', open);
  panel.setAttribute('aria-hidden', String(!open));
  btn.setAttribute('aria-expanded', String(open));
}

contactTriggers.forEach((btn) => {
  btn.addEventListener('click', () => {
    const panelId = btn.getAttribute('data-panel');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    const willOpen = !panel.classList.contains('is-open');

    contactTriggers.forEach((otherBtn) => {
      if (otherBtn !== btn) setPanelState(otherBtn, false);
    });

    setPanelState(btn, willOpen);
  });
});

// Modo presentación (botón o tecla P)
const presentationBtn = document.getElementById('presentationBtn');
function togglePresentationMode() {
  const active = document.body.classList.toggle('presentation-mode');
  if (presentationBtn) {
    presentationBtn.classList.toggle('active', active);
    presentationBtn.setAttribute('aria-pressed', String(active));
    presentationBtn.textContent = active ? 'Salir presentación' : 'Presentación';
  }
}

if (presentationBtn) {
  presentationBtn.addEventListener('click', togglePresentationMode);
}

// Pantalla completa (botón o tecla F)
const fullscreenBtn = document.getElementById('fullscreenBtn');
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', toggleFullscreen);
}

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const key = e.key.toLowerCase();
  if (key === 'f') toggleFullscreen();
  if (key === 'p') togglePresentationMode();
});

window.addEventListener('resize', updateCarousel);
syncNavigationUI();
