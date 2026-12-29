export const bezdna = {
  background: '#cebafa',
  lavender: '#dbd2f5',
  media: null as { film: string; poster: string } | null,
  lead: 'Плеер для открытия новой музыки.',
  intro:
    'Выберите трек, который нравится, и включите Дайв. Пока играет музыка, плеер соберёт продолжение.',
  dive: [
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
  directions: [
    { icon: 'Music', title: 'Похожие треки', tone: 'blue' },
    { icon: 'Profile', title: 'Похожие артисты', tone: 'red' },
    { icon: 'Modular', title: 'Тот же жанр', tone: 'teal' },
  ] as const,
  selection:
    'Дайв учитывает историю прослушиваний, исключает треки с дизлайком и отсеивает недавние повторы.',
  feedback: 'Лайки и пропуски',
};
