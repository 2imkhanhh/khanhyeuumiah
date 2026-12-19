import './style.css';
import { GIFT_CONFIG } from './config/giftConfig';
import { FestiveAudio } from './audio/FestiveAudio';
import { ChristmasExperience } from './scene/ChristmasExperience';
import { OverlayUI } from './ui/OverlayUI';

function bootstrap(): void {
  const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');

  if (!canvas || !uiRoot) {
    throw new Error('Không tìm thấy canvas hoặc ui-root để khởi chạy cảnh 3D.');
  }

  const audio = new FestiveAudio(GIFT_CONFIG.backgroundMusicUrl);
  let musicInteracted = false;

  const experience = new ChristmasExperience(canvas);

  const ui = new OverlayUI(uiRoot, GIFT_CONFIG, {
    onMorphChange: (mode) => {
      audio.playChime('morph');
      experience.morphTo(mode);
    },
    onToggleMusic: () => {
      musicInteracted = true;
      return audio.toggleMusic();
    },
    onResetCamera: () => {
      experience.resetCamera();
    },
    onOpenGiftButton: () => {
      audio.playChime('unlock');
    },
  });

  // Thắp sáng cây thông và cho ông già Noel xuất hiện ngay khi mở trang
  experience.unlockAndAssemble();

  // Thử phát nhạc ngay khi vào trang (nếu trình duyệt cho phép), nếu bị chặn autoplay sẽ tự phát ở lần chạm/phím đầu tiên
  const cleanupGestureListeners = () => {
    window.removeEventListener('pointerdown', startMusicOnFirstGesture);
    window.removeEventListener('keydown', startMusicOnFirstGesture);
  };

  const startMusicOnFirstGesture = (e: Event) => {
    const target = e.target as Element | null;
    if (target?.closest('#music-toggle-btn')) {
      cleanupGestureListeners();
      return;
    }
    cleanupGestureListeners();
    if (musicInteracted || audio.getIsPlaying()) return;
    void audio.startMusic().then((playing) => {
      ui.updateMusicButtonState(playing);
    });
  };

  void audio.startMusic().then((playing) => {
    ui.updateMusicButtonState(playing);
    if (!playing) {
      window.addEventListener('pointerdown', startMusicOnFirstGesture, { once: true });
      window.addEventListener('keydown', startMusicOnFirstGesture, { once: true });
    }
  });

  window.addEventListener('beforeunload', () => {
    cleanupGestureListeners();
    experience.dispose();
    audio.dispose();
  });
}

bootstrap();
