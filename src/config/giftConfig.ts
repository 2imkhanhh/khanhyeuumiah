export interface WishData {
  badge: string;
  title: string;
  date: string;
  message: string;
  /** Đường dẫn ảnh đặt trong thư mục public/photos/... (để trống nếu không dùng ảnh) */
  imageUrl?: string;
  accentColor: string;
}

export interface GiftConfig {
  recipientName: string;
  senderName: string;
  /** Đường dẫn nhạc nền đặt trong public/audio/... */
  backgroundMusicUrl?: string;
  /** 1 lời chúc hiển thị khi bấm vào nút "Nhận quà" */
  wish: WishData;
}

export const GIFT_CONFIG: GiftConfig = {
  recipientName: 'Yêu Dấu Của Anh',
  senderName: 'Anh',
  // Đường dẫn file nhạc đặt trong public/audio/:
  backgroundMusicUrl: '/audio/christmas.mp3',
  wish: {
    badge: 'Lời chúc Giáng Sinh',
    title: 'Hi yêuu dấu,',
    date: 'Mùa đông ấm áp cùng nhau',
    message: `Giáng sinh năm ni anh không về để đón với em được, nên đây là món quà nho nhỏ anh muốn dành cho miah nhân dịp Giáng sinh này. Hy vọng là miah sẽ thích ^^
              Giáng sinh vui vẻ nhé, yêu dấu của anh! Mong mọi điều em cố gắng đều có kết quả xứng đáng, mọi điều em mong đều sớm thành hiện thực. Và nhớ là em luôn có anh đồng hành, ủng hộ và support cho em đó nhaa.
              Anh hy vọng là từ mùa Giáng sinh sau anh đều sẽ được đón Giáng sinh cùng em.
              Yêu em nhiều❤️`,
    accentColor: '#fbbf24',
  },
};
