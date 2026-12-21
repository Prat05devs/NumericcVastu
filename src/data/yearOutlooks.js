/**
 * Adarshh Panndey's own readings of a calendar year, one entry per year. 2027 comes from his podcast on Podcast Hitzz07
 * (17 November 2026; copy supplied by the client on 19 November 2026). The journal post (data/posts/numerology-2027.js)
 * and the "How your 2027 will be" report (lib/yearReport.js) both read from here, so they can never disagree.
 *
 * number: the year's universal number · watch: [lead, text] pairs · areas: which Mulanks the year favours for what.
 */
export const YEAR_OUTLOOKS = {
  2027: {
    number: 2,
    mulanks: {
      1: {
        title: 'the leaders', born: '1st, 10th, 19th or 28th', ruler: 'the Sun (Surya)',
        intro: 'Mulank 1 people are natural leaders: ambitious, dignified and decisive.',
        outlook: 'The Sun (1) and the Moon (2) are natural friends, so 2027 should reward Mulank 1 people who laid solid business foundations in 2026. Because 2 is the number of partnership, success comes from working closely with a team and building alliances. Trying to manage everything alone is where setbacks come from.',
        watch: [
          ['Avoid aggressive decisions:', 'the Moon’s energy can bring mood swings and overthinking, and with them hasty mistakes.'],
          ['Check every document:', 'read legal agreements, contracts and business papers carefully before signing.'],
        ],
        remedies: [
          'Offer arghya (water) to the rising Sun every morning.',
          'Keep a respectful, supportive relationship with your father, elders or elder brothers.',
          'Donate jaggery (gud) or serve cows (gau seva).',
          'Check compatibility carefully before entering a new business partnership.',
        ],
      },
      2: {
        title: 'the intuitive and creative', born: '2nd, 11th, 20th or 29th', ruler: 'the Moon (Chandrama)',
        intro: 'Mulank 2 people are sensitive, empathetic, artistic and drawn to beauty.',
        outlook: '2027 carries their own Moon energy, which makes it an unusually strong year for Mulank 2. Adarshh expects rapid growth for people in creative arts, music, acting, beauty, media and public-facing roles where charm and expression count. It is also a good year for marriage, job changes, business pivots and travel abroad.',
        watch: [
          ['Don’t trust too quickly:', 'blind trust in business or personal relationships can lead to repeated financial or emotional loss.'],
          ['Manage overthinking:', 'a double dose of Moon energy can heighten anxiety, delay decisions and feed self-doubt.'],
        ],
        remedies: [
          'Meditate daily to quiet the mind.',
          'On Mondays, offer water (jal) to Lord Shiva while chanting Om Namah Shivaya, ideally from a silver lota, with a prayer of gratitude.',
          'Spend time with your mother, elder sister or grandmother.',
        ],
      },
      3: {
        title: 'the knowledge seekers', born: '3rd, 12th, 21st or 30th', ruler: 'Jupiter (Guru)',
        intro: 'Mulank 3 stands for wisdom, intellect, coaching and spiritual teaching.',
        outlook: 'Adarshh sees 2027 as a prosperous year for Mulank 3, because Jupiter and the Moon share deep mutual respect. People in education, training, coaching, publishing and advisory work can grow substantially by sharing what they know, and students aiming for higher education abroad should find strong support.',
        watch: [
          ['Keep your ethics first:', 'don’t become money-minded. Money follows when integrity and the purpose of teaching come first.'],
        ],
        remedies: [
          'Keep learning new skills and deepening your subject.',
          'Mentor junior colleagues or students and share what you know.',
        ],
      },
      4: {
        title: 'the logical strategists', born: '4th, 13th, 22nd or 31st', ruler: 'Rahu',
        intro: 'Mulank 4 people are sharp, analytical, hard-working and unconventional.',
        outlook: '2027 needs careful handling for Mulank 4, because Rahu and the Moon pull in opposite directions. Year 2 asks for stillness and steady care, while Rahu’s restless nature wants sudden shifts and experiments. Unplanned career jumps or hasty business moves can bring sudden disruption.',
        watch: [
          ['No untested ventures:', 'don’t launch risky, unproven projects in 2027. Maintain and refine the systems you built in 2026.'],
          ['Stay calm:', 'keep mental turbulence in check and avoid clashes with bosses or the authorities.'],
        ],
        remedies: [
          'Put stability ahead of speculative bets.',
          'Take advice from an experienced mentor before any major career or job move.',
        ],
      },
      5: {
        title: 'the adaptable communicators', born: '5th, 14th or 23rd', ruler: 'Mercury (Budh)',
        intro: 'Mulank 5 is the prince: youthful, articulate, energetic and versatile.',
        outlook: 'Adarshh names Mulank 5 among the most favoured numbers of 2027. In numerology the Moon is a protective mother to Mercury, the prince, so the year holds strong potential for wealth, promotions, new businesses, property and vehicle purchases, marriage and additions to the family. Romantic relationships can move smoothly towards lasting commitment.',
        watch: [
          ['Guard against stubbornness:', 'good times can make you spoilt or obstinate. Keep spending on luxuries in balance and plan travel wisely.'],
        ],
        remedies: [
          'Find a trustworthy mentor for structured guidance.',
          'Upgrade your communication and professional skills every month.',
          'Feed green gram (hari moong dal) to birds and serve cows.',
        ],
      },
      6: {
        title: 'the lovers of beauty and comfort', born: '6th, 15th or 24th', ruler: 'Venus (Shukra)',
        intro: 'Mulank 6 people thrive on beauty, romance, design, family life and refinement.',
        outlook: '2027 is a very positive cycle for Mulank 6, especially for career growth, business, marriage, luxury purchases, building property and travel abroad. The Moon (2) and Venus (6) are both gentle, feminine energies, so social charm and harmony should flourish.',
        watch: [
          ['Watch emotional swings:', 'two soft, emotional energies together can bring mood swings and impulsive spending.'],
          ['Keep a budget:', 'set firm limits on extravagant purchases.'],
        ],
        remedies: [
          'Wear white on Fridays, and give white items or sweets to your spouse or daughter.',
          'On Friday evenings, burn Bhimseni camphor with 5 cloves (laung) and 5 cardamoms (elaichi), picture what you hope for, and let the smoke spread through your home.',
          'Chant Om Shree Mahalaxmi Namo Namah.',
          'Spend time outdoors with your spouse on Fridays.',
        ],
      },
      7: {
        title: 'the spiritual researchers', born: '7th, 16th or 25th', ruler: 'Ketu',
        intro: 'Mulank 7 people are deep thinkers: intuitive, analytical and spiritually inclined.',
        outlook: 'Numbers 7 and 2 share quiet, reflective, intuitive qualities, which makes 2027 an excellent year for researchers, R&D specialists, scholars of the occult, spiritual seekers and anyone returning to paused studies. Travel abroad for education is especially favoured.',
        watch: [
          ['Avoid partnership businesses:', 'Mulank 7 people are prone to betrayal in joint ventures, so working independently is strongly advised.'],
          ['Look after your health:', 'he advises women with Mulank 7 in particular to keep up routine health checks and manage stress. Read legal papers carefully before signing.'],
        ],
        remedies: [
          'Set aside quiet time each day to settle your mind and listen to your intuition.',
          'Feed street dogs on Fridays or Saturdays, a key practice for balancing Ketu.',
          'Visit your family deity (kuldevta or ishta devta) or a spiritual place every 3 to 4 months.',
        ],
      },
      8: {
        title: 'the disciplined builders', born: '8th, 17th or 26th', ruler: 'Saturn (Shani)',
        intro: 'Mulank 8 people embody discipline, persistence, justice and practical effort.',
        outlook: '2027 calls for real caution for Mulank 8. In classical numerology the Moon (water) and Saturn (iron and earth) together form **vish yog**, an opposing pair. The combination can bring friction at work, unexpected job changes, slower business, legal hurdles, health concerns or strain in relationships.',
        watch: [
          ['No shortcuts, no ego battles:', 'stay strictly within the law and your ethics. Keep your ego in check and talk openly to protect your marriage.'],
        ],
        remedies: [
          'Worship Lord Shiva (Mahadev) regularly to balance the Moon’s energy.',
          'Worship Lord Hanuman, recite the Sunderkand, or arrange a Rudrabhishek.',
          'Avoid financial shortcuts, impulsive litigation and confrontation.',
        ],
      },
      9: {
        title: 'the courageous warriors', born: '9th, 18th or 27th', ruler: 'Mars (Mangal)',
        intro: 'Mulank 9 people are energetic, bold, fiery and humanitarian.',
        outlook: 'Mulank 9 meets an elemental clash in 2027: Mars is fire and Year 2 is water. The year asks for patience and calm, while Mars wants fast, forceful action, which can bring confusion, hasty business mistakes or anger in relationships. Even so, Adarshh expects strong growth in sport, healthcare, surgery, the healing arts, property and the occult sciences.',
        watch: [
          ['Control your temper:', 'unchecked anger can damage your career or your marriage. Don’t make major business changes in an emotional moment, or without first checking your personal year.'],
        ],
        remedies: [
          'Fast on Tuesdays and visit a Hanuman temple.',
          'Before you respond in an argument, pause or step away.',
          'Recite the Sunderkand and pray to Lord Hanuman and Lord Shiva.',
        ],
      },
    },
    areas: [
      {area: 'Wealth and financial gain', mulanks: [1, 3, 5, 6], focus: 'Earn from knowledge, teamwork and partnerships.'},
      {area: 'Job and career changes', mulanks: [2, 4, 5, 8], focus: 'Move thoughtfully, after checking your personal year.'},
      {area: 'Marriage and relationships', mulanks: [1, 2, 5, 6], focus: 'Good timing for long-term commitments and weddings.'},
      {area: 'Spending discipline', mulanks: [5, 6], focus: 'Balance luxuries and travel budgets.'},
      {area: 'Extra caution', mulanks: [4, 8, 9], focus: 'No aggressive shortcuts; stay calm, legally and emotionally.'},
      {area: 'Best all-round growth', mulanks: [1, 5, 6], focus: 'Strongest signs across career, love and money.'},
    ],
  },
};
