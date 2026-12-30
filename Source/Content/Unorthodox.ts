export const unorthodox = {
  stack: [
    { label: 'Preact', icon: 'Interface' },
    { label: 'TypeScript', icon: 'Code' },
    { label: 'WebSocket', icon: 'Cloud' },
    { label: 'Vite', icon: 'Rocket' },
  ],
  playUrl: 'https://disketaa.github.io/Unorthodox/',
  description: [
    { text: 'Многопользовательская браузерная игра', muted: false },
    { text: ' для компании, в которой побеждает ', muted: true },
    { text: 'оригинальность ответов', muted: false },
    { text: '.', muted: true },
  ],
  round: {
    question: 'Назовите то, что делает комнату уютной',
    repeated: { word: 'Камин', note: 'Ответ повторился' },
    unique: { word: 'Гирлянда', note: 'Уникальный ответ' },
  },
  creation: {
    idea: {
      title: 'Концепция',
      tag: { label: 'СВОИ ТЕМЫ', icon: 'Book' },
      tone: 'orange',
      text: [
        'Вместо поиска правильного ответа игрокам нужно избегать совпадений.',
        { break: true },
        'Игроки могут создавать ',
        { strong: 'собственные темы и вопросы' },
        '.',
      ],
    },
    design: {
      title: 'Дизайн',
      tag: { label: '12 ИГРОКОВ', icon: 'Gamepad' },
      tone: 'violet',
      text: [
        'Собрал игровой цикл: выбор темы, ответы, голосование и очки.',
        { break: true },
        'После игр с друзьями ',
        { strong: 'доработал баланс и добавил режим зрителя' },
        '.',
      ],
    },
    implementation: {
      title: 'Код',
      tag: { label: '352 КОММИТА', icon: 'Code' },
      tone: 'teal',
      text: [
        'Заменил WebRTC с TURN на ',
        { strong: 'собственный WebSocket-релей, развёрнутый на VPS' },
        '.',
        { break: true },
        { strong: 'Двухчасовая игра с друзьями прошла без сбоев' },
        '.',
      ],
    },
  },
} as const;
