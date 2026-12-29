import play from '../Assets/Bezdna/Play.svg';
import profile from '../Assets/Bezdna/Profile.svg';
import grid from '../Assets/Bezdna/Grid.svg';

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
  dive: [
    { strong: 'Дайв' },
    ' — режим рекомендаций, который',
    '\n',
    'автоматически подбирает ',
    { strong: 'новую музыку' },
    '\n',
    'на основе ',
    { strong: 'выбранного трека' },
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
  directions: [
    { icon: play, title: 'Похожие треки', colorKey: 'download' },
    { icon: profile, title: 'Похожие артисты', colorKey: 'blend' },
    { icon: grid, title: 'Тот же жанр', colorKey: 'repo' },
  ] as const,
  selection:
    'Дайв учитывает историю прослушиваний, исключает треки с дизлайком и отсеивает недавние повторы.',
  feedback: 'Лайки и пропуски',
};
