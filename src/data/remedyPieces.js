/**
 * Rudraksha, Vastu and the pieces of the crystal shop that the reports recommend (lib/report/models/pieces.js chooses them
 * for each chart). `slug` is the product's address in the shop. `number` is the birth number its stone belongs to in the
 * shop's own guide (commerce/packages/contracts/src/guidance.ts); null suits every chart. Tests compare the two.
 */
/** The bead of each number. */
export const RUDRAKSHA = {
  1: {
    mukhi: 1,
    slug: '1-mukhi-rudraksha-indonesian',
    name: '1 Mukhi Rudraksha',
    deity: 'Lord Shiva',
    text: 'Worn for leadership, clear decisions and inner strength. The 12 Mukhi is also linked with the Sun and is a common alternative.',
  },
  2: {
    mukhi: 2,
    slug: '2-mukhi-rudraksha-himalayan',
    name: '2 Mukhi Rudraksha',
    deity: 'Shiva and Parvati as one (Ardhanarishvara)',
    text: 'Worn for harmony between two people, a calm mind and peace in the family. It belongs to the Moon.',
  },
  3: {
    mukhi: 5,
    slug: '5-mukhi-rudraksha-nepal',
    name: '5 Mukhi Rudraksha',
    deity: 'Lord Shiva as Kalagni Rudra',
    text: 'The most widely worn bead, and the one tradition considers suitable for everyone. Chosen for peace, learning and daily prayer.',
  },
  4: {
    mukhi: 8,
    slug: '8-mukhi-rudraksha-indonesian',
    name: '8 Mukhi Rudraksha',
    deity: 'Lord Ganesha',
    text: 'Worn to remove obstacles, to finish delayed work and to steady a restless mind.',
  },
  5: {
    mukhi: 4,
    slug: '4-mukhi-rudraksha-nepal',
    name: '4 Mukhi Rudraksha',
    deity: 'Lord Brahma',
    text: 'Worn for speech, memory, study and business talks.',
  },
  6: {
    mukhi: 6,
    slug: '6-mukhi-rudraksha-nepal',
    name: '6 Mukhi Rudraksha',
    deity: 'Lord Kartikeya',
    text: 'Worn for love, focus, confidence and a settled home.',
  },
  7: {
    mukhi: 9,
    slug: '9-mukhi-rudraksha-indonesian',
    name: '9 Mukhi Rudraksha',
    deity: 'Maa Durga',
    text: 'Worn for courage, protection and strength in uncertain times.',
  },
  8: {
    mukhi: 7,
    slug: '7-mukhi-rudraksha-nepal',
    name: '7 Mukhi Rudraksha',
    deity: 'Maa Mahalakshmi',
    text: 'Worn for savings, steady work and relief from delays.',
  },
  9: {
    mukhi: 3,
    slug: '3-mukhi-rudraksha-himalayan',
    name: '3 Mukhi Rudraksha',
    deity: 'Agni, the fire god',
    text: 'Worn for energy, confidence and leaving the past behind.',
  },
};
/** For love when neither bead of that area suits the chart. */
export const GAURI_SHANKAR = {
  slug: 'gauri-shankar-rudraksha',
  name: 'Gauri Shankar Rudraksha',
  deity: 'Shiva and Parvati together',
  text: 'Two beads joined by nature. Worn for marriage, reunion and understanding between partners.',
};
/** The numbers whose bead helps each area of life, most fitting first. */
export const AREA_BEADS = {health: [3, 2, 9], love: [2, 6], career: [1, 5, 8, 4], business: [5, 4, 8, 3], money: [8, 3, 6]};
/** How a bead is worn and looked after. */
export const BEAD_CARE = [
  'Wash the new bead in clean water and dry it with a soft cloth.',
  'On a Monday morning after your bath, sit facing east, keep the bead before Lord Shiva and chant Om Namah Shivaya with a quiet mind. Then wear it.',
  'Wear it on a clean thread or in silver, touching the skin, around the neck or the wrist.',
  'Take it off before you use soap, perfume or chemicals, and oil it lightly a few times a year.',
];
/** Where each number of the Lo Shu grid sits in a home, what to do there and a piece that fits. */
export const DIRECTIONS = {
  1: {
    direction: 'North',
    text: 'North is the direction of 1, of water, career and new opportunity. Tradition also gives it to Kuber, the keeper of wealth.',
    steps: [
      'Keep the north light, clean and free of heavy cupboards.',
      'Place a small water feature or a picture of flowing water here.',
      'Keep shoes, dustbins and broken things away from this side.',
    ],
    piece: {number: 1, slug: 'sunstone-ganesha', name: 'Sunstone Ganesha'},
  },
  2: {
    direction: 'South-west',
    text: 'South-west belongs to 2, the number of 2027. It holds relationships, stability and the head of the family.',
    steps: [
      'Use the south-west room as the main bedroom if you can.',
      'Keep this corner heavier than the rest, with a wardrobe or a solid table.',
      'Display a happy photo of the couple or the family here, and keep no water feature in this corner.',
    ],
    piece: {number: 2, slug: 'selenite-tower-lamp', name: 'Selenite lamp'},
  },
  3: {
    direction: 'East',
    text: 'East belongs to 3, to sunrise, health, growth and learning.',
    steps: [
      'Open the east windows every morning and let the sunlight in.',
      'Keep green plants or natural wood here, and replace dried plants.',
      'Place the study table so that the student faces east.',
    ],
    piece: {number: 3, slug: 'citrine-tree', name: 'Citrine tree'},
  },
  4: {
    direction: 'South-east',
    text: 'South-east belongs to 4 and to Agni, the fire. It is linked with energy, cash flow and confidence.',
    steps: [
      'Keep the stove, a lamp or electrical items in this part.',
      'Keep a Himalayan salt lamp here, on a dry and stable surface.',
      'Avoid water tanks, sinks and the colour blue in this corner.',
    ],
    piece: {number: null, slug: 'himalayan-salt-pyramid-lamp', name: 'Himalayan salt lamp'},
  },
  5: {
    direction: 'Centre',
    text: 'The centre belongs to 5 and is called the Brahmasthan. It balances every other direction.',
    steps: [
      'Keep the middle of the home open, clean and well lit.',
      'Remove heavy furniture, stored boxes and anything broken from the centre.',
      'Once a day, put back whatever has collected in the middle.',
    ],
    piece: {number: 5, slug: 'green-aventurine-resin-pyramid', name: 'Green Aventurine pyramid'},
  },
  6: {
    direction: 'North-west',
    text: 'North-west belongs to 6 and to air. It carries support, friends, guests and movement.',
    steps: [
      'Hang wind chimes here, where they move freely and disturb no one.',
      'Use this side for the guest room, a vehicle or goods that must sell quickly.',
      'Keep the space airy, and do not let old newspapers or packaging collect here.',
    ],
    piece: {number: null, slug: 'crystal-wind-chime', name: 'Crystal wind chime'},
  },
  7: {
    direction: 'West',
    text: 'West belongs to 7, to children, creativity and the gains you receive.',
    steps: [
      'Keep the west clean, and a little heavier than the east.',
      'Use it for study, a children’s room or creative work.',
      'Repair leaking taps and broken switches here without delay.',
    ],
    piece: {number: 7, slug: 'tiger-eye-resin-pyramid', name: 'Tiger Eye pyramid'},
  },
  8: {
    direction: 'North-east',
    text: 'North-east belongs to 8 and is called Ishan, the most sacred corner. It carries wisdom, prayer and peace of mind.',
    steps: [
      'Keep your place of prayer here, clean and simple.',
      'Keep drinking water or a small pot of fresh water in this corner.',
      'If a toilet or a store is already here, keep it spotless and ask for a remedy before you rebuild anything.',
    ],
    piece: {number: 8, slug: 'amethyst-resin-pyramid', name: 'Amethyst pyramid'},
  },
  9: {
    direction: 'South',
    text: 'South belongs to 9, to fire, name, fame and rest.',
    steps: [
      'Sleep with your head towards the south.',
      'Display certificates, awards and red or orange colours here.',
      'Keep the south closed or heavier, and avoid a large water feature.',
    ],
    piece: {number: 9, slug: 'red-jasper-ganesha', name: 'Red Jasper Ganesha'},
  },
};
/** Prayer and Vastu for each area of life. `kua` is the purpose of the Kua direction that fits it (numerology.js KUA_PURPOSES). */
export const AREA_REMEDIES = {
  health: {
    label: 'Health and energy',
    prayer: 'Offer water to the rising Sun on as many mornings as you can, and give thanks for your health.',
    vastu: 'Keep the north-east and the centre of your home clean and open, and sleep with your head towards the south.',
    kua: 'wellbeing',
    kuaText: 'Your own Kua direction for rest and wellbeing is {direction}. Sit or rest facing it when you can.',
  },
  love: {
    label: 'Love, marriage and family',
    prayer: 'Pray to Shiva and Parvati together on Mondays, or to Maha Lakshmi on Fridays. If you have a partner, go together when you can.',
    vastu: 'Make the south-west your bedroom if you can. Keep things in pairs here, such as two lamps or two cushions, and remove pictures of storms or lonely people.',
    kua: 'relationships',
    kuaText: 'Your own Kua direction for relationships is {direction}. Sit facing it for important talks.',
  },
  career: {
    label: 'Career',
    prayer: 'Offer water to the rising Sun before work, and pray to Lord Hanuman on Tuesdays for courage.',
    vastu: 'Sit facing north or east when you work, with a solid wall behind you. Keep the north side of the desk clear.',
    kua: 'success',
    kuaText: 'Your own Kua direction for work is {direction}. Face it during interviews, calls and important work.',
  },
  business: {
    label: 'Business',
    prayer: 'On Wednesdays pray to Lord Ganesha before you open the shop or the laptop, and do the most important task first.',
    vastu: 'Place the owner’s seat in the south-west, facing north or east. Keep the entrance bright and clean, because that is where opportunity walks in.',
    kua: 'success',
    kuaText: 'Your own Kua direction for success is {direction}. Face it when you meet clients and sign papers.',
  },
  money: {
    label: 'Money and savings',
    prayer: 'On Fridays light a lamp for Maha Lakshmi, and give a little to someone in need the same day.',
    vastu: 'Keep your safe or locker in the south-west, opening towards the north. Keep the north of the home light, and repair every leaking tap.',
    kua: 'growth',
    kuaText: 'Your own Kua direction for steady growth is {direction}. Face it when you plan your money.',
  },
};
/** Pieces for each area of life: one is chosen from every `from` list. */
export const AREA_PIECES = {
  health: [
    {
      use: 'Wear it daily, and take it off before you bathe.',
      from: [
        {number: 2, slug: 'white-moonstone-bracelet', name: 'White Moonstone bracelet'},
        {number: 6, slug: 'clear-quartz-diamond-cut-bracelet', name: 'Clear Quartz bracelet'},
        {number: 5, slug: 'amazonite-bracelet', name: 'Amazonite bracelet'},
        {number: null, slug: '7-chakra-bracelet', name: '7 Chakra bracelet'},
      ],
    },
    {
      use: 'Keep it near the centre of your home, or beside the place where you sit quietly.',
      from: [{number: null, slug: '7-chakra-resin-pyramid', name: '7 Chakra pyramid'}],
    },
    {
      use: 'Light it in the evening in the south-east of your home, on a dry, stable surface.',
      from: [{number: null, slug: 'himalayan-salt-pyramid-lamp', name: 'Himalayan salt lamp'}],
    },
  ],
  love: [
    {
      use: 'Wear it daily, and take it off before you bathe.',
      from: [
        {number: 6, slug: 'rose-quartz-bracelet', name: 'Rose Quartz bracelet'},
        {number: 2, slug: 'white-moonstone-bracelet', name: 'White Moonstone bracelet'},
        {number: null, slug: 'blue-lace-agate-aa-bracelet', name: 'Blue Lace Agate bracelet'},
      ],
    },
    {
      use: 'Keep it in the south-west of your bedroom.',
      from: [
        {number: 6, slug: 'rose-quartz-tree', name: 'Rose Quartz tree'},
        {number: 2, slug: 'selenite-tower-lamp', name: 'Selenite lamp'},
        {number: null, slug: 'amethyst-and-rose-quartz-resin-pyramid', name: 'Amethyst and Rose Quartz pyramid'},
      ],
    },
    {
      use: 'Hang it in the north-west of your home, where it moves freely.',
      from: [{number: null, slug: 'crystal-wind-chime', name: 'Crystal wind chime'}],
    },
  ],
  career: [
    {
      use: 'Wear it daily, and take it off before you bathe.',
      from: [
        {number: 1, slug: 'sunstone-bracelet', name: 'Sunstone bracelet'},
        {number: 7, slug: 'tiger-eye-bracelet', name: 'Tiger Eye bracelet'},
        {number: 8, slug: 'lapis-lazuli-bracelet', name: 'Lapis Lazuli bracelet'},
        {number: null, slug: 'pyrite-bracelet', name: 'Pyrite bracelet'},
      ],
    },
    {
      use: 'Keep it on your work desk, where you can see it.',
      from: [
        {number: 5, slug: 'green-aventurine-ganesha', name: 'Green Aventurine Ganesha'},
        {number: 1, slug: 'sunstone-ganesha', name: 'Sunstone Ganesha'},
        {number: 7, slug: 'tiger-eye-ganesha', name: 'Tiger Eye Ganesha'},
        {number: null, slug: 'pyrite-ganesha', name: 'Pyrite Ganesha'},
      ],
    },
  ],
  business: [
    {
      use: 'Wear it daily, and take it off before you bathe.',
      from: [
        {number: 5, slug: 'green-aventurine-bracelet', name: 'Green Aventurine bracelet'},
        {number: 3, slug: 'citrine-bracelet', name: 'Citrine bracelet'},
        {number: null, slug: 'pyrite-bracelet', name: 'Pyrite bracelet'},
      ],
    },
    {
      use: 'Keep it at the entrance of your office or shop, facing inwards.',
      from: [
        {number: 5, slug: 'green-aventurine-elephant', name: 'Green Aventurine elephant'},
        {number: 7, slug: 'tiger-eye-elephant', name: 'Tiger Eye elephant'},
        {number: 3, slug: 'yellow-citrine-elephant', name: 'Yellow Citrine elephant'},
        {number: null, slug: 'black-agate-elephant', name: 'Black Agate elephant'},
      ],
    },
    {
      use: 'Keep it beside the cash counter or on your work table.',
      from: [{number: null, slug: 'vyapar-vridhi-yantra-green-jade', name: 'Vyapar Vridhi yantra'}],
    },
  ],
  money: [
    {
      use: 'Wear it daily, and take it off before you bathe.',
      from: [{number: 3, slug: 'citrine-bracelet', name: 'Citrine bracelet'}, {number: null, slug: 'pyrite-bracelet', name: 'Pyrite bracelet'}],
    },
    {
      use: 'Keep it in the north of your living room or office.',
      from: [
        {number: 3, slug: 'citrine-tree', name: 'Citrine tree'},
        {number: 5, slug: 'green-jade-tree', name: 'Green Jade tree'},
        {number: null, slug: 'pyrite-tree', name: 'Pyrite tree'},
      ],
    },
    {use: 'Keep it in the north, near your safe.', from: [{number: null, slug: 'kuber-yantra-green-jade', name: 'Kuber yantra'}]},
  ],
};
/** A piece for the whole home. */
export const HOME_PIECE = {
  number: null,
  slug: 'sukh-samriddhi-yantra-black-agate',
  name: 'Sukh Samriddhi yantra',
  use: 'Keep it in the living room, where the whole family passes it every day.',
};
/** The everyday stone of each birth number. */
export const BIRTH_STONES = {
  1: {number: 1, slug: 'sunstone-bracelet', name: 'Sunstone bracelet'},
  2: {number: 2, slug: 'white-moonstone-bracelet', name: 'White Moonstone bracelet'},
  3: {number: 3, slug: 'citrine-bracelet', name: 'Citrine bracelet'},
  4: {number: 4, slug: 'smoky-quartz-bracelet', name: 'Smoky Quartz bracelet'},
  5: {number: 5, slug: 'green-aventurine-bracelet', name: 'Green Aventurine bracelet'},
  6: {number: 6, slug: 'rose-quartz-bracelet', name: 'Rose Quartz bracelet'},
  7: {number: 7, slug: 'tiger-eye-bracelet', name: 'Tiger Eye bracelet'},
  8: {number: 8, slug: 'lapis-lazuli-bracelet', name: 'Lapis Lazuli bracelet'},
  9: {number: 9, slug: 'carnelian-bracelet', name: 'Carnelian bracelet'},
};
/** Remedies of the client’s method (reportGuidance.js and reportReadings.js, by id) that the shop has as a piece. */
export const PRACTICE_PIECES = {
  mala: 'rudraksha-mala',
  quartz: 'clear-quartz-diamond-cut-bracelet',
  'salt-lamp': 'himalayan-salt-pyramid-lamp',
  'wind-chimes': 'crystal-wind-chime',
  'crystal-mala': 'clear-quartz-diamond-cut-bracelet',
};
