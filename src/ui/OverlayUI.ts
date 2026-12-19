import {
  createElement,
  Gift,
  Heart,
  Music,
  RotateCcw,
  Trees,
  VolumeX,
  X,
} from 'lucide';
import gsap from 'gsap';
import { GiftConfig } from '../config/giftConfig';
import { MorphShapeMode } from '../scene/shapeGenerators';

export interface OverlayHandlers {
  onMorphChange: (mode: MorphShapeMode) => void;
  onToggleMusic: () => Promise<boolean>;
  onResetCamera: () => void;
  onOpenGiftButton?: () => void;
}

type LucideIconData = typeof Gift;

function renderIcon(iconNode: LucideIconData, className: string): SVGElement {
  return createElement([
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      class: className,
    },
    iconNode,
  ]);
}

export class OverlayUI {
  private hudEl!: HTMLDivElement;
  private wishModalEl!: HTMLDivElement;
  private musicBtnEl!: HTMLButtonElement;
  private morphButtons = new Map<MorphShapeMode, HTMLButtonElement>();

  constructor(
    private readonly root: HTMLElement,
    private readonly config: GiftConfig,
    private readonly handlers: OverlayHandlers
  ) {
    this.buildDOM();
  }

  private buildDOM(): void {
    this.root.innerHTML = '';

    // =========================================================================
    // 1. HUD CHÍNH
    // =========================================================================
    this.hudEl = document.createElement('div');
    this.hudEl.className =
      'pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-3.5 sm:px-6 safe-top safe-bottom opacity-0';

    // Top Bar
    const topBar = document.createElement('div');
    topBar.className = 'flex items-start justify-between gap-2 sm:gap-3';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'pointer-events-auto max-w-[58%] sm:max-w-md';
    titleWrap.innerHTML = `
      <h2 class="font-serif-display text-xl sm:text-3xl font-semibold text-amber-50 drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] leading-tight">
        Merry Christmas, ${this.escapeHtml(this.config.recipientName)}
      </h2>
    `;

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0';

    this.musicBtnEl = this.createActionButton(Music, 'Nhạc nền', async () => {
      const playing = await this.handlers.onToggleMusic();
      this.updateMusicButtonState(playing);
    });
    this.musicBtnEl.id = 'music-toggle-btn';
    const resetBtn = this.createActionButton(RotateCcw, 'Toàn cảnh', () => {
      this.closeWishModal();
      this.handlers.onResetCamera();
    });

    actionsWrap.append(this.musicBtnEl, resetBtn);
    topBar.append(titleWrap, actionsWrap);

    // Bottom Dock (Morph modes + Nút Nhận quà)
    const bottomDock = document.createElement('div');
    bottomDock.className = 'flex flex-col items-center w-full';

    const dockBar = document.createElement('div');
    dockBar.className =
      'pointer-events-auto rounded-2xl p-1.5 sm:p-2 flex items-center justify-center gap-1.5 sm:gap-2 max-w-full overflow-x-auto bg-gradient-to-r from-[#0a2217]/85 via-[#18121f]/85 to-[#2b0f16]/85 backdrop-blur-md border border-amber-300/30 shadow-[0_10px_28px_rgba(0,0,0,0.45)]';

    const modes: Array<{
      mode: MorphShapeMode;
      label: string;
      icon: LucideIconData;
    }> = [
        { mode: 'tree', label: 'Cây thông', icon: Trees },
        { mode: 'heart', label: 'Trái tim', icon: Heart },
      ];

    modes.forEach(({ mode, label, icon }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium whitespace-nowrap transition';
      btn.appendChild(renderIcon(icon, 'w-3.5 h-3.5 shrink-0'));
      const span = document.createElement('span');
      span.textContent = label;
      btn.appendChild(span);

      btn.addEventListener('click', () => {
        this.setActiveMorphButton(mode);
        this.closeWishModal();
        this.handlers.onMorphChange(mode);
      });

      this.morphButtons.set(mode, btn);
      dockBar.appendChild(btn);
    });

    const divider = document.createElement('div');
    divider.className = 'w-px h-5 bg-amber-300/30 mx-0.5';
    dockBar.appendChild(divider);

    const receiveGiftBtn = document.createElement('button');
    receiveGiftBtn.id = 'receive-gift-btn';
    receiveGiftBtn.type = 'button';
    receiveGiftBtn.className =
      'cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#e11d48] border border-amber-200/65 px-3 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold text-white shadow-[0_0_18px_rgba(220,38,38,0.42)] hover:brightness-110 active:scale-[0.97] whitespace-nowrap transition';
    receiveGiftBtn.appendChild(renderIcon(Gift, 'w-3.5 h-3.5 text-amber-200 shrink-0'));
    const giftSpan = document.createElement('span');
    giftSpan.textContent = 'Nhận quà';
    receiveGiftBtn.appendChild(giftSpan);
    receiveGiftBtn.addEventListener('click', () => {
      this.handlers.onOpenGiftButton?.();
      this.showWishModal();
    });
    dockBar.appendChild(receiveGiftBtn);

    bottomDock.append(dockBar);
    this.hudEl.append(topBar, bottomDock);
    this.root.appendChild(this.hudEl);

    gsap.to(this.hudEl, {
      opacity: 1,
      duration: 0.9,
      delay: 0.4,
      ease: 'power2.out',
    });

    this.setActiveMorphButton('tree');
    this.updateMusicButtonState(false);

    // =========================================================================
    // 2. MODAL HIỂN THỊ 1 LỜI CHÚC KHI BẤM NHẬN QUÀ
    // =========================================================================
    this.wishModalEl = document.createElement('div');
    this.wishModalEl.className =
      'pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 safe-top safe-bottom bg-slate-950/65 backdrop-blur-sm opacity-0';
    this.wishModalEl.style.display = 'none';
    this.wishModalEl.addEventListener('click', (e) => {
      if (e.target === this.wishModalEl) this.closeWishModal();
    });
    this.root.appendChild(this.wishModalEl);
  }

  private createActionButton(
    icon: LucideIconData,
    label: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', label);
    btn.className =
      'cursor-pointer glass-pill inline-flex items-center justify-center gap-1.5 rounded-full h-10 min-w-10 px-2.5 sm:px-3.5 text-xs font-medium text-slate-100 hover:border-amber-300/50 hover:text-amber-200 active:scale-95 transition';
    btn.appendChild(renderIcon(icon, 'w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300'));
    const span = document.createElement('span');
    span.className = 'hidden sm:inline';
    span.textContent = label;
    btn.appendChild(span);
    btn.addEventListener('click', onClick);
    return btn;
  }

  public updateMusicButtonState(playing: boolean): void {
    this.musicBtnEl.innerHTML = '';
    this.musicBtnEl.appendChild(
      renderIcon(
        playing ? Music : VolumeX,
        `w-4 h-4 sm:w-3.5 sm:h-3.5 ${playing ? 'text-amber-300' : 'text-slate-400'}`
      )
    );
    const span = document.createElement('span');
    span.className = 'hidden sm:inline';
    span.textContent = playing ? 'Đang phát' : 'Tắt nhạc';
    this.musicBtnEl.appendChild(span);
  }

  public setActiveMorphButton(activeMode: MorphShapeMode): void {
    this.morphButtons.forEach((btn, mode) => {
      const isTree = mode === 'tree';
      if (mode === activeMode) {
        btn.className = isTree
          ? 'cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-gradient-to-r from-[#15803d] via-[#16a34a] to-[#22c55e] border border-amber-200/50 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-amber-50 whitespace-nowrap shadow-[0_0_16px_rgba(34,197,94,0.4)] transition'
          : 'cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-gradient-to-r from-[#db2777] via-[#ec4899] to-[#f472b6] border border-pink-200/55 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap shadow-[0_0_16px_rgba(236,72,153,0.45)] transition';
      } else {
        btn.className = isTree
          ? 'cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#0e301f]/80 border border-emerald-400/25 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium text-emerald-100 hover:bg-[#14452c]/90 hover:border-emerald-300/45 whitespace-nowrap transition'
          : 'cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#3b1228]/80 border border-pink-400/30 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium text-pink-100 hover:bg-[#521837]/90 hover:border-pink-300/50 whitespace-nowrap transition';
      }
    });
  }

  public showWishModal(): void {
    const { wish } = this.config;

    this.wishModalEl.innerHTML = `
      <div class="pointer-events-auto paper-letter relative w-full max-w-[720px] max-h-[86dvh] overflow-y-auto custom-scroll rounded-2xl px-5 py-7 sm:px-11 sm:py-10 text-left">
        <button
          id="wish-close"
          type="button"
          aria-label="Đóng"
          class="cursor-pointer absolute right-3 top-3 sm:right-4 sm:top-4 rounded-full p-2 text-[#6b4d37]/70 hover:bg-amber-900/10 hover:text-[#3b291c] transition"
        ></button>

        ${wish.imageUrl
        ? `<div class="mb-5 overflow-hidden rounded-xl border border-amber-900/15 aspect-[16/10] bg-amber-950/10 shadow-sm">
                 <img src="${this.escapeHtml(wish.imageUrl)}" alt="${this.escapeHtml(wish.title)}" class="w-full h-full object-cover" />
               </div>`
        : ''
      }

        <h3 class="font-script text-[clamp(1.3rem,5vw,2.15rem)] font-bold text-[#6e2b25] pr-7 sm:pr-9 mb-5 leading-snug">
          ${this.escapeHtml(wish.title)}
        </h3>

        <p class="font-script text-[23px] sm:text-[26px] font-medium text-[#3b291c] leading-[40px] whitespace-pre-line">${this.escapeHtml(wish.message)}</p>
      </div>
    `;

    this.wishModalEl
      .querySelector('#wish-close')
      ?.appendChild(renderIcon(X, 'w-4 h-4'));

    this.wishModalEl.querySelector('#wish-close')?.addEventListener('click', () => {
      this.closeWishModal();
    });

    this.wishModalEl.classList.remove('pointer-events-none');
    this.wishModalEl.classList.add('pointer-events-auto');
    this.wishModalEl.style.display = 'flex';
    gsap.fromTo(
      this.wishModalEl,
      { opacity: 0, scale: 0.96, y: 12 },
      { opacity: 1, scale: 1, y: 0, duration: 0.38, ease: 'power3.out' }
    );
  }

  public closeWishModal(): void {
    if (this.wishModalEl.style.display === 'none') return;
    this.wishModalEl.classList.remove('pointer-events-auto');
    this.wishModalEl.classList.add('pointer-events-none');
    gsap.to(this.wishModalEl, {
      opacity: 0,
      y: 10,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => {
        this.wishModalEl.style.display = 'none';
      },
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
