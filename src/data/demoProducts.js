const createDemoImage = (label, colorA, colorB, accent) => (
  `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${colorA}" />
          <stop offset="1" stop-color="${colorB}" />
        </linearGradient>
        <radialGradient id="glow" cx="30%" cy="20%" r="70%">
          <stop offset="0" stop-color="#fff7e6" stop-opacity=".78" />
          <stop offset="1" stop-color="#fff7e6" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="900" rx="72" fill="url(#bg)" />
      <circle cx="180" cy="160" r="260" fill="url(#glow)" />
      <circle cx="700" cy="230" r="130" fill="${accent}" opacity=".32" />
      <circle cx="680" cy="700" r="220" fill="#211c17" opacity=".10" />
      <path d="M170 620 C300 500 450 720 610 560 C690 480 760 520 810 585 L810 820 L170 820 Z" fill="#fff7e6" opacity=".42" />
      <text x="80" y="780" fill="#fffaf0" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="4">ONLINE STONE</text>
    </svg>
  `)}`
);

export const demoProducts = [
  {
    id: 9001,
    name: 'Aurora Home Care Kit',
    description: 'A warm everyday bundle for quiet rooms, tidy counters, and useful rituals.',
    price: 37,
    stock: 18,
    sales: 128,
    category: 'Home',
    categoryId: 1,
    status: 'Approved',
    imageUrl: createDemoImage('HOME', '#9b5b3e', '#d9b88f', '#f4c27a'),
  },
  {
    id: 9002,
    name: 'Botanical Wellness Drops',
    description: 'A compact wellness essential with soft natural tones and a clean daily rhythm.',
    price: 24,
    stock: 32,
    sales: 96,
    category: 'Health',
    categoryId: 2,
    status: 'Approved',
    imageUrl: createDemoImage('HEALTH', '#486a53', '#b8c7a3', '#e7c67f'),
  },
  {
    id: 9003,
    name: 'Pet Comfort Blanket',
    description: 'A friendly comfort piece for pets, sofas, and the slower hours of the day.',
    price: 42,
    stock: 11,
    sales: 74,
    category: 'Pet',
    categoryId: 3,
    status: 'Approved',
    imageUrl: createDemoImage('PET', '#6a4c3a', '#d2a477', '#e8d6bc'),
  },
  {
    id: 9004,
    name: 'Daily Ritual Organizer',
    description: 'A calm neutral organizer for daily carry, small tools, and loose desk rituals.',
    price: 19,
    stock: 25,
    sales: 51,
    category: 'General',
    categoryId: 4,
    status: 'Approved',
    imageUrl: createDemoImage('GENERAL', '#4c5f75', '#c8bca5', '#d49a68'),
  },
];
