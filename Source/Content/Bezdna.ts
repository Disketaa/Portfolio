import grid from '../Assets/Bezdna/Grid.svg';
import volume from '../Assets/Bezdna/Volume.svg';
import signal from '../Assets/Bezdna/Signal.svg';

export const bezdna = {
  background: '#cebafa',
  media: null as { film: string; poster: string } | null,
  lead: 'Плеер для открытия новой музыки.',
  intro: [
    { strong: 'Дайв' },
    ' — режим рекомендаций, который автоматически подбирает новую музыку на основе выбранного трека.',
  ],
  links: [
    {
      label: 'Скачать',
      href: 'https://github.com/Disketaa/Bezdna/releases/latest',
      icon: 'Download',
      colorKey: 'download',
    },
    { label: 'Репо', href: 'https://github.com/Disketaa/Bezdna', icon: 'Github', colorKey: 'repo' },
  ] as const,
  tags: [
    { label: 'Rust', icon: 'Gear' },
    { label: 'Tauri 2', icon: 'Desktop' },
    { label: 'TypeScript', icon: 'Code' },
    { label: 'SQLite', icon: 'Modular' },
  ] as const,
  engine: 'Аудиодвижок',
  note: [
    { strong: 'Сеть и декодирование отделены от аудиовывода' },
    '. Проигрыватель читает готовые сэмплы из буфера.',
  ],
  stages: [
    ['Источники', 'Yandex Music', 'SoundCloud'],
    ['Сеть', 'HTTP Range / HLS', 'HttpPool'],
    ['Декодирование', 'Symphonia', 'Отдельный поток'],
    ['Буфер', 'PCM ring · f32', 'Фиксированная ёмкость'],
    ['Вывод', 'RingOutputSource', 'Rodio → устройство'],
  ],
  branches: [
    {
      icon: grid,
      route: '02 ↘ Prefetch',
      title: 'Следующий трек',
      text: ['Заранее подгружает ', { strong: 'начало потока' }, '.'],
    },
    {
      icon: volume,
      route: '03 → 05 · EBU R128',
      title: 'Громкость',
      text: ['Выравнивает громкость ', { strong: 'без компрессии' }, '.'],
    },
    {
      icon: signal,
      route: '05 ↘ Tauri',
      title: 'Реакция на звук',
      text: ['Четыре частотные полосы управляют ', { strong: 'реакцией интерфейса' }, '.'],
    },
  ],
};
