/**
 * Adarshh's own mobile number method, from his "Mobile Number Numerology Master Sheet" (21 December 2026).
 * The King number is the Mulank. The rules (totals, pairs, repeats, avoid list) are his. A total is judged by Mulank and
 * Bhagyank together, which is how his own completed reports reach their lucky, unlucky and neutral numbers (two of them are
 * checked in tests/numerology.mjs). The wording is ours: his health
 * notes are written as care to take, never as a prediction of illness, because a number cannot diagnose anyone.
 */

/** How each King number treats a mobile total. `mixed` marks the starred 4 and 8, listed as both lucky and enemy. */
export const KING_TOTALS = {
  1: {lucky: [1, 2, 3, 5, 9], strongEnemy: [8], neutral: [4, 6, 7]},
  2: {lucky: [1, 3, 5], enemy: [4, 9], strongEnemy: [8], neutral: [2, 6, 7]},
  3: {lucky: [1, 2, 3, 5, 7], strongEnemy: [6], neutral: [4, 8, 9]}, // 7 is starred: lucky, and also listed as neutral
  4: {lucky: [1, 6, 7], mixed: [4, 8], enemy: [2, 9], neutral: [3, 5]},
  5: {lucky: [1, 2, 3, 5, 6], neutral: [4, 7, 8, 9]},
  6: {lucky: [4, 5, 6, 7], strongEnemy: [3], neutral: [1, 2, 8, 9]},
  7: {lucky: [1, 4, 5, 6], neutral: [2, 3, 7, 8, 9]},
  8: {lucky: [3, 5, 6], mixed: [4, 8], strongEnemy: [1, 2], neutral: [7, 9]},
  9: {lucky: [1, 3, 5], enemy: [2, 4], neutral: [6, 7, 8, 9]},
};

/** The totals worth choosing, each with its full totals in order of preference. */
export const PREFERRED_TOTALS = {
  1: {order: [46, 64, 37, 55], purpose: 'Career, job and government matters, authority, respect, fame and politics'},
  3: {order: [66, 39, 30], purpose: 'Overall prosperity, luck, knowledge, teaching and health'},
  5: {order: [41, 32, 50, 59], purpose: 'Overall balance, education, profession, business, communication and money flow'},
  6: {order: [42, 24, 33, 60], purpose: 'Comfort, relationships and money flow. 42 suits marriage and 33 suits going abroad'},
};

/**
 * Neighbouring digits, read in both orders unless the reverse has its own entry (12 and 21, 13 and 31).
 * kind: good, neutral or negative; `very`: marked "very" or "most" negative; `avoid`: on the "don't select" list;
 * `care`: what to do about it.
 */
const PAIRS = {
  12: {kind: 'good', effect: 'An attractive presence, a habit of saving and a helpful life partner.'},
  13: {kind: 'good', effect: 'Good education and good advice. People respect you, and you are special in your circle.'},
  31: {kind: 'good', effect: 'Good education, respect and popularity. This order also makes a person professional.'},
  15: {kind: 'good', effect: 'Your good work makes your father known and respected.'},
  25: {kind: 'good', effect: 'A healing touch. It suits medicine and the occult sciences, helping others out of trouble, and success through air travel. Take care with finance work.'},
  29: {kind: 'good', effect: 'A decent amount of money, often with the support of others. Keep the ego in check.'},
  37: {kind: 'good', effect: 'A complete personality that turns knowledge into benefit.'},
  38: {kind: 'good', effect: 'It suits real estate and counselling. You can make peace between two sides.'},
  47: {kind: 'good', effect: 'Honest and brilliant, with integrity above all. This is the Rahu and Ketu pair.'},
  57: {kind: 'good', effect: 'A pair for speakers and writers. It suits public relations, and many people come to you for advice.'},
  69: {kind: 'good', effect: 'Good management and good planning. Keep clear limits with the opposite sex.'},
  78: {kind: 'good', effect: 'A healer’s pair: idealistic, and able to solve problems by your own strength.'},

  17: {kind: 'neutral', effect: 'Money-related work does not stop, and a job with good facilities is possible. Someone close to you may be in government service. Marriage needs care, and profit should never rest on an untruth.', care: 'Keep your word at home and in business, and settle doubts by talking early.'},
  19: {kind: 'neutral', effect: 'You get what you want and stay in a high place: professional, influential and freedom-loving.'},
  21: {kind: 'neutral', effect: 'An attractive presence, but money is easily wasted.'},
  24: {kind: 'neutral', effect: 'Many plans run in the mind at once. Patience brings the result; keep negative thinking away.'},
  35: {kind: 'neutral', effect: 'Success away from home and a good financial position, though ready cash can run short.'},
  36: {kind: 'neutral', avoid: true, effect: 'A person of principle with good knowledge. Studies can face barriers, and presenting what you know is a struggle.', care: 'Practise explaining one idea aloud every day, and finish one course before starting another.'},
  39: {kind: 'neutral', effect: 'A love of display, and two sides to the nature.'},
  49: {kind: 'neutral', avoid: true, effect: 'A pull towards risky work or work in uniform.', care: 'Take only risks you have written down and can afford, and stay clearly within the rules.'},
  56: {kind: 'neutral', effect: 'Business-minded, but you hesitate to ask for your own money.'},
  58: {kind: 'neutral', avoid: true, effect: 'A calculating mind that suits finance and thinks in large sums, but money gets stuck.', care: 'Take an advance, put payment dates in writing and follow up every week.'},
  59: {kind: 'neutral', effect: 'Harsh words can spoil a relationship. Often seen with science or commerce studies.'},
  79: {kind: 'neutral', effect: 'Success often comes after living away from the father.'},

  14: {kind: 'negative', effect: 'Loans, legal notices and hard work for each result. Health needs attention.', care: 'Take no new loan without a repayment plan, and answer every notice before its last date.'},
  16: {kind: 'negative', very: true, effect: 'Strain in married life, worry about a spouse’s health, and income that stays limited.', care: 'Keep one fixed time each day for your spouse, and do not use this number for salary or business payments.'},
  18: {kind: 'negative', very: true, effect: 'Misunderstanding between father and son, trouble in government matters and frequent job changes. A spouse’s health needs care.', care: 'Keep government papers complete and up to date, and do not leave a job before the next one is confirmed in writing.'},
  23: {kind: 'negative', effect: 'Many rivals, though none of them can really harm you.', care: 'Share your plans only when they are finished, and do not answer rivals in anger.'},
  26: {kind: 'negative', effect: 'A break in studies and a strong pull towards money or the opposite sex. A married woman may have friction with her mother-in-law.', care: 'Finish what you are studying before you add anything new, and keep up routine health check-ups.'},
  27: {kind: 'negative', effect: 'Good intuition, but the joints need care.', care: 'Walk or stretch every day, drink enough water, and see a doctor about any pain that stays.'},
  28: {kind: 'negative', effect: 'Money comes, but much of it can go on medical bills. Bad company can harm you. This pair is known as Vish Yog.', care: 'Keep health insurance and an emergency fund, and step away from company that costs you peace or money.'},
  34: {kind: 'negative', effect: 'Health in the family needs attention, above all breathing and the legs.', care: 'Practise slow breathing every morning, and do not delay a check-up for anyone at home.'},
  45: {kind: 'negative', effect: 'Repeated visits to hospitals or courts, and a feeling of restriction.', care: 'Settle disputes by agreement where you can, and keep medical and legal papers in one file.'},
  46: {kind: 'negative', effect: 'Complications in love, including attraction outside the relationship. Marriage outside the community is possible.', care: 'Be open about whom you talk to, and do not hide calls or messages from your partner.'},
  48: {kind: 'negative', very: true, effect: 'Problems that take long to settle, and less closeness in married life. Health needs regular attention.', care: 'Have a full health check-up once a year, and set aside time for your partner every week.'},
  67: {kind: 'negative', effect: 'A love marriage is possible, but married life can be disturbed. A spouse’s health needs care.', care: 'Talk over differences the same day, and keep relatives out of small quarrels.'},
  68: {kind: 'negative', effect: 'The eyes and general health need care.', care: 'Have your eyes tested once a year, and rest them from the screen every hour.'},
  89: {kind: 'negative', effect: 'A principled person who argues often. Health needs care in later life.', care: 'Let the other person finish before you reply, and build healthy habits now.'},
};
export const pairOf = (pair) => PAIRS[pair] || PAIRS[[...pair].reverse().join('')] || null;

/** One digit repeated. The effect is significant only when the digit comes three or more times in the number. */
export const REPEATS = {
  0: {effect: 'Repeated zeros are best avoided in a mobile number.', care: 'Do the important work of the day from another number if you have one.'},
  1: {effect: 'Emotion, ego and attitude. You tend to speak fast.', care: 'Speak slowly, and let the other person finish.'},
  2: {effect: 'Mood swings and too much emotion.', care: 'Do not take decisions in an emotional hour. Sleep on time, and speak to someone you trust when you feel low.'},
  3: {effect: 'Hunger for knowledge, but less grounded.', care: 'Put one thing you learn into practice each week.'},
  4: {effect: 'Delay, struggle and headaches.', care: 'Start work earlier than you need to, and keep your desk and papers in order.'},
  5: {effect: 'Laziness, though communication and money can increase.', care: 'Keep a fixed waking time and finish one task before noon.'},
  6: {effect: 'A love of luxury and travel, but comforts may be missing when you need them.', care: 'Save first and spend on comfort afterwards.'},
  7: {effect: 'Mood swings, overthinking and inner unrest, with a pull towards spirituality.', care: 'Sit quietly for ten minutes a day, and write your worries down instead of repeating them.'},
  8: {effect: 'Delay, disturbance and obstacles.', care: 'Follow up twice and keep extra time in every plan.'},
  9: {effect: 'Debt and anger.', care: 'Clear the smallest debt first, and do not answer calls in anger.'},
};
/** Doubles on the "don't select" list. Any digit three times in a row is on it too. */
export const AVOID_DOUBLES = [0, 2, 4, 7, 8, 9];

/** What a birth date or name adds to a pair. dob: how often each digit comes in the date of birth. `bars`: do not choose the pair. */
export const PAIR_CONDITIONS = [
  {pairs: ['29', '92'], bars: true, applies: ({day}) => day === 29, text: 'You were born on the 29th, so this pair can bring relationship problems.'},
  {pairs: ['17', '71'], bars: true, applies: ({dob}) => dob[7] >= 2, text: 'Your birth date already has more than one 7, so this pair is not advised for you.'},
  {pairs: ['17', '71'], bars: true, applies: ({dob}) => !dob[2] && !dob[5] && !dob[6], text: '2, 5 and 6 are all missing from your birth date, so this pair can bring serious relationship problems.'},
  {pairs: ['34', '43'], bars: true, applies: ({dob}) => dob[8] >= 3, text: 'Your birth date has 8 three or more times, so this pair is not advised for you.'},
  {pairs: ['68', '86'], bars: true, applies: ({dob}) => dob[1] >= 2, text: 'Your birth date has more than one 1, so this pair is not advised for you.'},
  {pairs: ['22'], applies: ({initial}) => ['B', 'K', 'R'].includes(initial), text: 'Your name begins with B, K or R, so the emotional effect of 22 is stronger for you.'},
];

export const KING_LABELS = {lucky: 'Lucky', neutral: 'Neutral', mixed: 'Short-term only', enemy: 'Enemy', strongEnemy: 'Strong enemy'};
export const PAIR_LABELS = {good: 'Benefic', neutral: 'Neutral', negative: 'Malefic', very: 'Very malefic'};
export const AVOIDED_PAIR = {good: 'Benefic, but not for you', neutral: 'Neutral, best avoided'};
/** The overall reading: how Mulank and Bhagyank treat the total, then whether anything on the avoid list appears. */
export const MOBILE_VERDICTS = {
  luckyClean: ['This number suits you', 'The total is lucky for both your Mulank and your Bhagyank, and nothing on the avoid list appears. Keep it for your main calls, your bank and your work.'],
  luckyMarked: ['The total suits you, but some digits need a remedy', 'The total is lucky for both your Mulank and your Bhagyank, so the number supports you overall. Some of its digits are on the avoid list. Start their remedies now, and choose a cleaner number when you next change.'],
  neutralClean: ['This number is neutral for you', 'The total neither helps nor harms, and nothing on the avoid list appears. There is no need to change it for numerology alone.'],
  neutralMarked: ['This number gives little support', 'The total is neutral in your chart, and some of its digits are on the avoid list. Start their remedies now. A lucky total with cleaner digits would serve you better.'],
  mixed: ['This number suits short-term use only', 'The total is both lucky and an enemy in your chart. Use it for travel, a project or a second line, not as your main number.'],
  enemy: ['This number works against you', 'The total is an enemy of your Mulank or your Bhagyank. Plan a change to a lucky total. Until then, follow the remedies and avoid using this number for important deals.'],
};
/** What to do when the total itself is difficult. */
export const TOTAL_ISSUES = {
  mixed: 'Your mobile total suits your chart for short-term matters only. Talks start well and then stall.',
  enemy: 'Your mobile total is an enemy of your Mulank or your Bhagyank. Calls may bring delays, unclear promises or disputes more often than you would like.',
  strongEnemy: 'Your mobile total is a strong enemy of your Mulank or your Bhagyank, the hardest result in this method. Effort made through this number can bring delay, dispute or loss.',
  steps: ['For your main number, choose one of the lucky totals in chapter 7.', 'Until you change it, confirm money, dates and terms in writing after every important call.', 'Move your most important contacts to the new number first, and keep the old one active until every account is updated.'],
};
/** Short lines to read on the phone each morning. */
export const PHONE_AFFIRMATIONS = ['My words are clear, and people hear them with goodwill.', 'I care for my body every day, and my energy stays steady.', 'I give time and respect to the people I love.', 'Good work reaches me, and I use my money wisely.'];
