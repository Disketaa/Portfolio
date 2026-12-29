export const bezdna = {
  background: '#cebafa',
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
