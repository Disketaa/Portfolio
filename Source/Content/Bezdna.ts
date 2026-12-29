export const bezdna = {
  background: '#cebafa',
  lavender: '#dbd2f5',
  lead: 'Плеер для открытия новой музыки.',
  intro: [
    'Bezdna можно скачать ',
    { strong: 'бесплатно' },
    '.',
    '\n',
    'Плеер ещё ',
    { strong: 'в разработке' },
    ',',
    '\n',
    'исходный код доступен на ',
    { strong: 'GitHub' },
    '.',
  ],
  links: [
    {
      label: 'Скачать',
      href: 'https://github.com/Disketaa/Bezdna/releases/latest',
      icon: 'Download',
      colorKey: 'download',
    },
    {
      label: 'Репозиторий',
      href: 'https://github.com/Disketaa/Bezdna',
      icon: 'Github',
      colorKey: 'repo',
    },
  ] as const,
  tags: [
    { label: 'Rust', icon: 'Gear' },
    { label: 'Tauri 2', icon: 'Desktop' },
    { label: 'TypeScript', icon: 'Code' },
    { label: 'SQLite', icon: 'Modular' },
  ] as const,
};

export const stages = [
  {
    title: 'Загрузка',
    tool: 'HTTP Range / HLS',
    text: 'Плеер получает трек по частям. Пока звучит один, он может загрузить начало следующего.',
  },
  {
    title: 'Декодирование',
    tool: 'Symphonia',
    text: 'В отдельном потоке декодер превращает сжатые данные в звуковые сэмплы.',
  },
  {
    title: 'Буфер',
    tool: 'PCM · f32',
    text: 'Сэмплы занимают свободные ячейки. После чтения эти ячейки можно заполнить снова.',
  },
  {
    title: 'Вывод',
    tool: 'Rodio',
    text: 'Когда устройству нужен звук, плеер берёт готовые сэмплы из буфера, не дожидаясь сети.',
  },
];

export const features = [
  {
    title: 'Смена трека',
    tool: 'Prefetch',
    text: 'Пока играет текущий трек, плеер заранее запрашивает первые байты или HLS-сегменты следующего. При переключении декодер уже может начать работу.',
  },
  {
    title: 'Громкость',
    tool: 'EBU R128',
    text: 'Плеер измеряет громкость трека и учитывает межсэмпловые пики. Ко всем каналам он применяет один коэффициент. Контраст тихих и громких фрагментов сохраняется.',
  },
  {
    title: 'Свет обложки',
    tool: 'Tauri events',
    text: 'Анализатор делит звук на четыре частотные полосы. Когда уровни меняются, Tauri передаёт их интерфейсу. Бас и высокие частоты подсвечивают разные детали обложки.',
  },
];

export const layouts = [
  { id: 'path', label: '01 · Путь сигнала' },
  { id: 'index', label: '02 · Разбор по функциям' },
  { id: 'buffer', label: '03 · Обрыв сети' },
  { id: 'tape', label: '04 · Кассета' },
] as const;
