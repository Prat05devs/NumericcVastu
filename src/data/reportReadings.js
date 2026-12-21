/**
 * Wording for the yearly, name, mobile and marriage reports. The verdicts come from the client's friend, neutral, enemy
 * and short-term chart (lib/numerology.js); this file only puts each verdict into words. Adarshh reviews it before sale.
 */

/** How each of a person's numbers meets the number that rules the year. */
export const YEAR_LAYERS = {
  mulank: {label: 'Mulank', friend: 'Your nature and the year support each other. Being yourself is enough to move ahead.', neutral: 'The year neither helps nor blocks your nature. Your own effort decides the result.', enemy: 'The year works against your usual style. Slow down before you react.'},
  bhagyank: {label: 'Bhagyank', friend: 'Your life direction gets support. Good for steps that matter over many years.', neutral: 'Your direction stays steady. Continue without expecting a sudden turn.', enemy: 'Your long-term plans may meet delays. Protect them; do not abandon them.'},
  name: {label: 'Name number', friend: 'People receive your name warmly. Meet, introduce yourself and follow up.', neutral: 'Your name neither gains nor loses. Clear communication does the work.', enemy: 'You may be misunderstood. Put important things in writing.'},
  phone: {label: 'Phone number', friend: 'Calls and messages bring useful connections.', neutral: 'Everyday calls carry on as usual.', enemy: 'Calls and messages may be misread or bring delays.'},
  personalYear: {label: 'Personal year', friend: 'Your own year and the year around you move together.', neutral: 'Your own year follows a separate rhythm from the year around you. Keep to yours.', enemy: 'Your own year and the year around you pull apart. Take one priority at a time.'},
};

/** Whether the personal year suits the birth number. */
export const YEAR_WITH_BIRTH = {
  friend: 'This personal year suits your birth number, so its opportunities come to you more easily.',
  neutral: 'This personal year is neutral to your birth number, so it gives back what you put in.',
  enemy: 'This personal year does not come naturally to your birth number. Follow its advice on purpose, step by step.',
  shortTerm: 'This personal year helps your birth number for short tasks. Avoid long commitments made in a hurry.',
};

/** The overall verdict on a name or phone number, from Mulank and Bhagyank together. */
export const NAME_VERDICTS = {
  friend: ['Your name supports your birth numbers', 'The full name number is friendly in your chart. The name carries your effort forward, so use it in full and keep one spelling everywhere.'],
  neutral: ['Your name is neutral to your birth numbers', 'The name neither lifts nor holds back your chart. Neutral does not mean unsuitable, and it is not a reason by itself to change a spelling.'],
  enemy: ['Your name works against one of your birth numbers', 'The full name number is an enemy of your Mulank or Bhagyank in the compatibility chart. You may feel that your effort is noticed late. This is the case in which a spelling review is most useful.'],
  shortTerm: ['Your name gives short-term support only', 'This number is accepted for short-term matters but not for long-term ones. A spelling review is worth considering before you use the name on something meant to last.'],
};
export const PHONE_VERDICTS = {
  friend: ['This number supports you', 'The total is friendly in your chart. Keep it for your main calls, your bank and your work.'],
  neutral: ['This number is neutral for you', 'The total neither helps nor harms. There is no need to change it for numerology alone.'],
  enemy: ['This number works against your chart', 'The total is an enemy of your Mulank or Bhagyank. If you are choosing a new number, look for a friendly total. Until then, avoid using this one for important deals.'],
  shortTerm: ['This number suits short-term use only', 'The total is accepted for short-term matters but not for long-term ones. Use it for travel, a project or a second line, not as your main number.'],
};

/** Name numbers 1–9: first = how the first name is received in daily life, full = how the full name works in formal life. */
export const NAME_READINGS = {
  1: {first: 'People sense confidence and expect you to take the lead.', full: 'On papers, profiles and introductions, the name asks for authority. It suits founders, managers and independent professionals.'},
  2: {first: 'People find you gentle and easy to speak with.', full: 'The name builds trust slowly and suits care, counselling, creative and partnership work. State your terms clearly so kindness is not taken for agreement.'},
  3: {first: 'People come to you for advice and good conversation.', full: 'The name carries the tone of a teacher. It suits education, writing, consulting and any role where knowledge is the service.'},
  4: {first: 'People find you different and hard to place at first.', full: 'The name suits technology, research and unusual ideas. Recognition can come suddenly, so keep your records and commitments in order.'},
  5: {first: 'People find you quick, friendly and easy to remember.', full: 'The name moves well in business, sales, media and trade. Keep one clear message, because people meet you in many roles.'},
  6: {first: 'People sense warmth, taste and care.', full: 'The name suits design, beauty, hospitality, family business and service. It attracts goodwill; protect it with fair boundaries.'},
  7: {first: 'People find you thoughtful and a little private.', full: 'The name suits research, healing, spiritual and specialist work. Explain what you do in simple words, so that depth is not mistaken for distance.'},
  8: {first: 'People take you seriously and expect responsibility.', full: 'The name suits administration, law, finance and long projects. Results come slowly and last; patience is part of the name.'},
  9: {first: 'People feel your energy as soon as you enter.', full: 'The name suits leadership in action, medicine, defence, sport, property and social work. Pair its force with a calm manner.'},
};

/** Phone totals 1–9 in everyday use. */
export const PHONE_READINGS = {
  1: {energy: 'A leader’s number. Calls tend to ask you to decide, start or take charge.', use: 'Good for your own business, leadership and first contact with important people.', care: 'Listen before you instruct, and let the other person finish.'},
  2: {energy: 'A gentle number. Calls turn personal and people share their feelings.', use: 'Good for family, care work, counselling and long client relationships.', care: 'Do not settle money matters in an emotional call.'},
  3: {energy: 'A teacher’s number. People call for guidance and information.', use: 'Good for teaching, consulting, coaching and publishing.', care: 'Decide which advice is free and which is your work.'},
  4: {energy: 'An unusual number. Calls bring sudden changes and unexpected contacts.', use: 'Good for technology, research and online work.', care: 'Confirm plans in writing and be careful with unknown callers.'},
  5: {energy: 'A trader’s number. Conversation, deals and movement come easily.', use: 'Good for business, sales, media and travel.', care: 'Keep a note of what you promise; many calls make it easy to forget.'},
  6: {energy: 'A warm number. Calls bring family, comfort and people who like you.', use: 'Good for design, beauty, hospitality, events and family use.', care: 'Set hours, or other people’s needs will fill your day.'},
  7: {energy: 'A quiet number. Fewer calls, but deeper ones.', use: 'Good for study, research, healing and spiritual work.', care: 'For sales or a busy public role you may need to make the first call yourself.'},
  8: {energy: 'A serious number. Calls are about work, duty and responsibility.', use: 'Good for administration, finance, legal and long-term projects.', care: 'Expect delays in replies and follow up with patience.'},
  9: {energy: 'A forceful number. Calls are urgent, direct and full of energy.', use: 'Good for emergency, medical, sports, property and social work.', care: 'Do not answer in anger; wait and call back.'},
};

/** Marriage: what each compared layer means and what each result says. */
export const COUPLE_LAYERS = {
  birth: ['Mulank with Mulank', 'Daily life, habits and temperament'],
  destiny: ['Bhagyank with Bhagyank', 'Life direction and long-term goals'],
  birthDestiny: ['First Mulank with second Bhagyank', 'How the first person’s nature fits the second person’s path'],
  destinyBirth: ['First Bhagyank with second Mulank', 'How the first person’s path fits the second person’s nature'],
  name: ['Name with name', 'How you speak to and introduce each other'],
};
export const COUPLE_RESULTS = {
  friend: ['Supportive', 'You understand each other here without much effort.'],
  neutral: ['Neutral', 'Neither pull nor resistance. What you build here depends on both of you.'],
  enemy: ['Needs care', 'Your natural styles differ here. Agree in advance how you will handle it.'],
  shortTerm: ['Short-term only', 'This pair gets along for a while and then tires. Keep renewing your agreements.'],
  double: ['Repeated pair', 'The same heavy number twice. The strengths double, and so does the pressure.'],
};
export const COUPLE_OVERALL = {
  strong: ['A strongly supportive match', 'Both main comparisons are friendly: daily nature and life direction support each other. The work is to keep giving time to a bond that comes easily.'],
  good: ['A good match', 'One main comparison is friendly and the other is neutral. There is a natural support to lean on, and one area that grows with shared effort.'],
  steady: ['A steady, neutral match', 'Neither main comparison pulls you together or apart. Respect, clear talk and shared plans decide how strong this marriage becomes.'],
  mixed: ['A match with support and friction', 'One main comparison is friendly and the other needs care. The support is real, and so is the difference. Talk about the second area before it becomes a habit of argument.'],
  care: ['A match that needs conscious care', 'The main comparisons ask for effort. This is not a reason to refuse or leave a relationship. It shows where agreements, patience and guidance matter most.'],
};
export const COUPLE_QUESTIONS = {
  considering: ['Where will we live, and with whom?', 'How will we handle income, saving and support to both families?', 'What does each of us expect about work after marriage?', 'Do we both want children, and when?', 'How will we settle a disagreement when both of us are upset?'],
  married: ['Which responsibility feels unfair at the moment, and how can we divide it again?', 'What do we each need more of: time, help, appreciation or space?', 'Which money decision needs both of us this year?', 'Which old argument keeps returning, and what is it really about?', 'What will we do together every week that is only for us?'],
};

/** What goes wrong when a name or phone number clashes with a core number, and the practical fix. */
export const ISSUES = {
  nameFull: {
    enemy: 'Your full name number is an enemy of this core number. Effort can go unnoticed, papers and approvals can take longer, and people may form the wrong first impression.',
    shortTerm: 'Your full name number supports this core number for a short while only. Things begin well under this name and then lose strength.',
    steps: ['Keep one spelling everywhere: identity papers, bank, signature and profiles. Mixed spellings weaken any name.', 'Have a new spelling checked before you use it. It must be friendly to both your Mulank and your Bhagyank, not only one.', 'Until then, use the colours of your friendly numbers on your visiting card, profile picture and work desk.'],
  },
  nameFirst: {
    enemy: 'Your first name number is an enemy of this core number. It is the name you hear all day, so the strain shows in everyday dealings: small misunderstandings and tiredness around people.',
    shortTerm: 'Your first name number supports this core number for short tasks only. Daily contact begins warmly and needs effort to last.',
    steps: ['In introductions and work messages, use your full name if its number is friendlier than your first name.', 'Ask close people to call you by one fixed form of your name instead of many short forms.'],
  },
  phone: {
    enemy: 'Your phone total is an enemy of this core number. Calls may bring delays, unclear promises or disputes more often than you would like.',
    shortTerm: 'Your phone total suits this core number for short-term matters only. Talks start well and then stall.',
    steps: ['For your main number, choose one whose digits add up to a friendly number. The chapter on choosing a number lists them.', 'Until you change it, confirm money, dates and terms in writing after every important call.', 'Move your most important contacts to the new number first and keep the old one active until every account is updated.'],
  },
  phoneName: {
    enemy: 'Your phone total is an enemy of your name number. People may reach you easily and still misread you.',
    shortTerm: 'Your phone total and your name number support each other for a short while only.',
    steps: ['Begin calls with your full name and the reason for the call.', 'Save your full name, in one spelling, on your WhatsApp profile and caller ID.'],
  },
};
/** Practical fixes when one of a person's numbers is difficult in the year being read. */
export const YEAR_STEPS = {
  bhagyank: ['Keep long-term plans moving in small, regular steps instead of one large push.', 'Review big decisions with an experienced person before you commit.'],
  name: ['Use one spelling of your full name everywhere this year.', 'Confirm important conversations in writing the same day.'],
  phone: ['Settle money and terms face to face, then confirm them in writing.', 'If you plan to change your number this year, choose a total that is friendly in your chart.'],
  personalYear: ['Choose one main priority for each quarter and finish it before the next.', 'Use the colours of your friendly numbers on important days.'],
};
export const CALLED_BY = {
  year: 'This number rules 2027 and is missing in your chart, so the year asks for exactly what does not come easily to you.',
  personalYear: 'This is your personal year number and it is missing in your chart, so its lessons need practice this year.',
  period: 'This number rules your Maha Dasha in 2027 and is missing in your chart, so its support has to be built.',
};
/** What goes wrong between two people when a comparison is not friendly, and how to mend it. */
export const COUPLE_ISSUES = {
  birth: ['Your daily habits and tempers rub against each other. Small things such as timing, tone and tidiness can turn into arguments.', ['Agree on three house rules that both of you choose, and review them every month.', 'Pause an argument when either of you asks, and return to it the same day.']],
  destiny: ['Your life directions pull differently. One may want to settle while the other wants to move, spend or change.', ['Write one shared five-year plan covering home, work, money and family.', 'Give each person one personal goal that the other promises to support.']],
  birthDestiny: ['The first person’s nature can unsettle the second person’s plans.', ['Before changing a joint plan, the first person asks and waits for an answer.', 'The second person explains the long-term reason, not only the decision.']],
  destinyBirth: ['The first person’s goals can feel heavy to the second person’s nature.', ['Share plans early and in small steps, so they do not arrive as a surprise.', 'Set aside one evening a week that has no talk of work or duty.']],
  name: ['The way you address each other can sound harsher than you mean.', ['Use one affectionate name for each other that both of you like.', 'Say appreciation aloud once a day, using the person’s name.']],
};
export const COUPLE_REPEATED = 'Both of you carry the same heavy number here, so stubbornness and silence can double.';
export const COUPLE_SHORT = 'This pair works well for short periods and then needs a fresh agreement.';
