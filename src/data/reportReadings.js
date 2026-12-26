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

/** The three name layers Adarshh checks, in his order: first name, then full name, then soul energy number. */
export const NAME_LAYERS = {
  nameFirst: {label: 'First name', intro: 'Your first name is the name you hear all day, from family, friends and colleagues. It shapes how people meet you and how everyday dealings go, so it has to suit your date of birth as much as your full name does.'},
  nameFull: {label: 'Full name', intro: 'Your full name is the one on your papers, accounts and introductions. It works in formal life: career, reputation, approvals and anything meant to last.'},
  soul: {label: 'Soul energy number', intro: 'The soul energy number comes from the vowels of your full name. It describes your inner drive: what you want deep down, what gives you peace and what drains you, whatever role you play outside.'},
};
/** What each result means for one name layer beside Mulank (nature, daily life) or Bhagyank (life path, long-term results). */
export const NAME_ALIGNMENT = {
  nameFirst: {
    mulank: {friend: 'The name you hear every day suits your nature. People meet the real you, and daily dealings feel easy.', neutral: 'The name neither helps nor resists your nature. How you speak and behave decides the impression.', enemy: 'The name you hear every day pulls against your nature. Small misunderstandings and tiredness around people can follow.', shortTerm: 'The name suits your nature in short meetings. Long daily contact needs more effort to stay warm.'},
    bhagyank: {friend: 'Your first name supports your life path, so everyday contacts tend to open useful doors.', neutral: 'Your first name neither opens nor closes doors on your life path. Your effort sets the pace.', enemy: 'Your first name pulls against your life path. Help can arrive late, or people may misjudge your aims.', shortTerm: 'Your first name helps your life path for short tasks; long plans need extra care.'},
  },
  nameFull: {
    mulank: {friend: 'Your formal name matches your nature, so what you sign and present feels like you and is received that way.', neutral: 'Your formal name is neutral to your nature. It neither adds to nor takes from the impression you make.', enemy: 'Your formal name clashes with your nature. You may feel your work is noticed late or credited to others.', shortTerm: 'Your formal name suits your nature for short projects; in long ones it loses strength.'},
    bhagyank: {friend: 'Your formal name supports your life path: approvals, career steps and long-term plans move more smoothly.', neutral: 'Your formal name is neutral to your life path. Results follow steady work rather than luck.', enemy: 'Your formal name works against your life path. Papers, approvals and big steps can meet delays.', shortTerm: 'Your formal name helps your life path for a while, then needs fresh effort.'},
  },
  soul: {
    mulank: {friend: 'What you want inside matches how you naturally act, so you feel at ease with yourself.', neutral: 'Your inner wishes and your nature go separate ways without fighting. Make time for what you want inside.', enemy: 'What you want inside and how you act pull apart. You may feel restless or not at peace even when things go well.', shortTerm: 'Your inner wishes and your nature agree in the short run; over time they ask for balance.'},
    bhagyank: {friend: 'Your inner drive supports your life path. Doing what your destiny asks also satisfies you.', neutral: 'Your inner drive and your life path are neutral to each other. Choose work that also feeds you inside.', enemy: 'Your inner drive pulls against your life path. Success may not feel satisfying until the two are balanced.', shortTerm: 'Your inner drive helps your life path in short stretches; build rest into long ones.'},
  },
};
/** The verdict on each layer, from Mulank and Bhagyank together. Chapter numbers point into the name report. */
export const NAME_ALIGNED = {
  nameFirst: {friend: ['Your first name is aligned with your date of birth', 'It supports your birth numbers and clashes with neither. Keep using it as it is.'], neutral: ['Your first name is neutral to your date of birth', 'It neither helps nor harms. This alone is not a reason to change it.'], enemy: ['Your first name is not aligned with your date of birth', 'It is an enemy of your Mulank or Bhagyank. Chapter 7 gives the remedy, and chapter 10 shows how a spelling change would move your numbers.'], shortTerm: ['Your first name is aligned for short-term matters only', 'For anything meant to last, follow the remedy in chapter 7.']},
  nameFull: {friend: ['Your full name is aligned with your date of birth', 'It supports your birth numbers and clashes with neither. Use it in full and keep one spelling everywhere.'], neutral: ['Your full name is neutral to your date of birth', 'It neither lifts nor holds back your chart. Neutral does not mean unsuitable.'], enemy: ['Your full name is not aligned with your date of birth', 'It is an enemy of your Mulank or Bhagyank. This is the case in which a spelling review is most useful. Chapter 7 gives the remedy.'], shortTerm: ['Your full name is aligned for short-term matters only', 'Consider a spelling review before you use the name on something meant to last.']},
  soul: {friend: ['Your soul energy is aligned with your date of birth', 'Your inner drive and your birth numbers support each other.'], neutral: ['Your soul energy is neutral to your date of birth', 'Your inner drive follows its own course. Give it time and attention.'], enemy: ['Your soul energy is not aligned with your date of birth', 'Your inner drive and your birth numbers pull apart. Chapter 7 gives the remedy.'], shortTerm: ['Your soul energy is aligned for short spells only', 'Chapter 7 gives the remedy that keeps it steady.']},
};
/** First name numbers 1–9 in everyday life, explained point by point (Adarshh asked for more than one line, 25 December 2026). */
export const FIRST_NAME_POINTS = {meet: 'How people meet you', talk: 'In conversation', helps: 'Where it helps you', watch: 'What to watch', most: 'Make the most of it'};
export const SOUL_POINTS = {want: 'What you want deep down', peace: 'What gives you peace', drain: 'What drains you', care: 'How to look after it'};
/** Name numbers 1–9: first = the first name in daily life, full = the full name in formal life, soul = the soul energy number. */
export const NAME_READINGS = {
  1: {
    first: {meet: 'People sense confidence before you speak. They expect you to know your mind and often hand you the lead without being asked.', talk: 'You speak directly and get to the point. People listen when you decide, but they can take a short reply as pride.', helps: 'Starting things, leading a team, meeting senior people and speaking for a group.', watch: 'Ordering instead of asking, and not hearing others out. People may feel managed rather than included.', most: 'Introduce yourself with a steady handshake, and ask one question before you give your view.'},
    full: 'On papers, profiles and introductions, the name asks for authority. It suits founders, managers and independent professionals.',
    soul: {want: 'To stand on your own feet, be respected and lead your own life.', peace: 'Freedom to decide, and work you can call your own.', drain: 'Being controlled, ignored or made to wait on others.', care: 'Keep one area of life where the decisions are yours.'},
  },
  2: {
    first: {meet: 'People find you gentle, kind and easy to approach. They open up to you quickly and trust you with personal matters.', talk: 'You listen well and sense what is not said. You may agree to keep the peace and give your real view later, or never.', helps: 'Care work, counselling, partnerships, client relations and any role built on trust.', watch: 'Moods that change with the people around you, and saying yes when you mean no.', most: 'Say what you need in one clear sentence early in the conversation, and keep promises small and certain.'},
    full: 'The name builds trust slowly and suits care, counselling, creative and partnership work. State your terms clearly so kindness is not taken for agreement.',
    soul: {want: 'Closeness, love and a sense of belonging.', peace: 'Calm relationships, a secure home and being understood.', drain: 'Conflict, coldness and being taken for granted.', care: 'Tell close people what you need instead of waiting for them to guess.'},
  },
  3: {
    first: {meet: 'People see you as someone who knows. They come to you for advice, an opinion or an explanation, often soon after meeting you.', talk: 'Good conversation comes naturally: you explain clearly, give examples and enjoy sharing what you have learnt. People leave feeling they gained something.', helps: 'Teaching, consulting, writing, guiding juniors and any work where people pay for your knowledge.', watch: 'Giving advice nobody asked for, or turning a talk into a lecture. Free advice can also eat up your time.', most: 'Ask what the other person wants before you advise. Decide which help is friendly and which is your paid work.'},
    full: 'The name carries the tone of a teacher. It suits education, writing, consulting and any role where knowledge is the service.',
    soul: {want: 'To learn, grow wiser and guide others.', peace: 'Study, teaching and being respected for what you know.', drain: 'Work without meaning and people who will not listen.', care: 'Learn something every week, and share it.'},
  },
  4: {
    first: {meet: 'People find you different and hard to place at first. You may be remembered for an unusual idea or opinion.', talk: 'You question the usual way and say what others will not. It can sound like argument even when you mean it as a fresh idea.', helps: 'Technology, research, problem solving, new methods and work that needs a different view.', watch: 'Sudden changes of plan, and being misunderstood when others cannot follow your thinking.', most: 'Explain the reason behind an unusual idea before the idea itself, and confirm plans in writing.'},
    full: 'The name suits technology, research and unusual ideas. Recognition can come suddenly, so keep your records and commitments in order.',
    soul: {want: 'To do things your own way and change what does not work.', peace: 'Space to think differently and solve real problems.', drain: 'Rigid rules, routine for its own sake and being misunderstood.', care: 'Give your ideas a structure and a deadline so they reach the world.'},
  },
  5: {
    first: {meet: 'People find you quick, friendly and easy to remember. You make contacts quickly and fit into most groups.', talk: 'You speak easily, with humour and examples, and can talk to anyone. Conversations with you rarely feel slow.', helps: 'Sales, business, media, travel, networking and any role that lives on communication.', watch: 'Promising too much in a lively moment, and moving to the next topic before finishing this one.', most: 'After each important talk, note what you promised and follow up within a day.'},
    full: 'The name moves well in business, sales, media and trade. Keep one clear message, because people meet you in many roles.',
    soul: {want: 'Freedom, variety and new experiences.', peace: 'Movement, travel, conversation and work that keeps changing.', drain: 'Being tied down, routine and long silence.', care: 'Plan change into your week so you do not break what is working.'},
  },
  6: {
    first: {meet: 'People sense warmth, good taste and care. They feel comfortable with you and remember how you made them feel.', talk: 'You speak kindly and look for harmony. You make others feel welcome, though you may avoid a hard truth.', helps: 'Design, beauty, hospitality, family business, events and work that serves people.', watch: 'Pleasing everyone, and letting other people’s needs fill your time.', most: 'Keep your warmth and add clear terms: time, money and what you can and cannot do.'},
    full: 'The name suits design, beauty, hospitality, family business and service. It attracts goodwill; protect it with fair boundaries.',
    soul: {want: 'Love, beauty and a happy home.', peace: 'Harmony in the family, beautiful surroundings and caring for others.', drain: 'Quarrels, mess and feeling unappreciated.', care: 'Care for yourself as you care for others, and accept help.'},
  },
  7: {
    first: {meet: 'People find you thoughtful and a little private. They sense depth but may need time to know you.', talk: 'You think before you speak and prefer one deep conversation to small talk. Your silence can be read as distance.', helps: 'Research, analysis, healing, spiritual work and specialist roles.', watch: 'Keeping feelings inside and being misunderstood, which can leave you feeling alone.', most: 'Share your thinking in simple words, and say what you feel, even briefly.'},
    full: 'The name suits research, healing, spiritual and specialist work. Explain what you do in simple words, so that depth is not mistaken for distance.',
    soul: {want: 'Truth, understanding and inner peace.', peace: 'Solitude, study, prayer and time in nature.', drain: 'Noise, shallow company and being rushed.', care: 'Keep a little quiet time every day, and share your inner world with one trusted person.'},
  },
  8: {
    first: {meet: 'People take you seriously and expect responsibility from you. You come across as mature, sometimes older than your years.', talk: 'You speak carefully and keep your word. You rarely say more than needed, so people may find you strict or reserved.', helps: 'Administration, law, finance, long projects and roles that need patience and discipline.', watch: 'Recognition that comes late, and a serious mood that keeps people at a distance.', most: 'Show appreciation aloud, and let people see the care behind your seriousness.'},
    full: 'The name suits administration, law, finance and long projects. Results come slowly and last; patience is part of the name.',
    soul: {want: 'Security, achievement and lasting results.', peace: 'Order, steady progress and being trusted with responsibility.', drain: 'Waste, injustice and effort that goes unrewarded.', care: 'Celebrate progress along the way, not only the final result.'},
  },
  9: {
    first: {meet: 'People feel your energy as soon as you enter. You come across as bold, active and ready to act.', talk: 'You speak with force and conviction and defend what you believe in. Heated moments can turn into arguments.', helps: 'Leadership in action, medicine, defence, sport, property and social work.', watch: 'Anger and impatience, especially when others are slow.', most: 'Pause before you reply when you feel the heat, and put your energy into the task, not the argument.'},
    full: 'The name suits leadership in action, medicine, defence, sport, property and social work. Pair its force with a calm manner.',
    soul: {want: 'To act, protect and make a difference.', peace: 'Brave work, helping others and physical activity.', drain: 'Injustice, helplessness and sitting idle.', care: 'Give your energy a cause and a daily outlet, such as exercise.'},
  },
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

/** What goes wrong when a name number clashes with a core number, and the practical fix. */
export const ISSUES = {
  nameFull: {
    enemy: 'Your full name number is an enemy of this core number. Effort can go unnoticed, papers and approvals can take longer, and people may form the wrong first impression.',
    shortTerm: 'Your full name number supports this core number for a short while only. Things begin well under this name and then lose strength.',
    steps: ['Keep one spelling everywhere: identity papers, bank, signature and profiles. Mixed spellings weaken any name.', 'Have a new spelling checked before you use it. It must be friendly to both your Mulank and your Bhagyank, not only one.', 'Until then, use the colours of your friendly numbers on your visiting card, profile picture and work desk.'],
  },
  soul: {
    enemy: 'Your soul energy number is an enemy of this core number. Inner wishes and outer life pull apart, so even success may not bring peace of mind.',
    shortTerm: 'Your soul energy number supports this core number for short spells only. Contentment comes and goes.',
    steps: ['Give fifteen minutes a day to what feeds you inside: prayer, study, music or quiet.', 'Keep up your birth-number remedy, which steadies the inner and outer life together.', 'If a spelling is reviewed, have its vowels checked too, because they make the soul energy number.'],
  },
  nameFirst: {
    enemy: 'Your first name number is an enemy of this core number. It is the name you hear all day, so the strain shows in everyday dealings: small misunderstandings and tiredness around people.',
    shortTerm: 'Your first name number supports this core number for short tasks only. Daily contact begins warmly and needs effort to last.',
    steps: ['In introductions and work messages, use your full name if its number is friendlier than your first name.', 'Ask close people to call you by one fixed form of your name instead of many short forms.'],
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
/**
 * Remedies for number 5 from the second sample report Adarshh sent (21 December 2026). Only the short reports use them;
 * the complete report on sale keeps its approved list (REMEDY_PRACTICES in reportGuidance.js).
 */
export const FIVE_PRACTICES = [
  {id: 'crystal-mala', title: 'Crystal mala or bracelet', kind: 'wear', triggers: [{number: 5}], how: 'Wear a crystal mala or a crystal bracelet. Let it remind you to finish one conversation or task before the next.', rhythm: 'Wear it daily.'},
  {id: 'budh-yantra', title: 'Budh yantra placement', kind: 'place', triggers: [{number: 5}], how: 'Place a Budh Pyra yantra in the north of your home, or a Surya Budh yantra in the north or east. Keep the centre of the home open.', rhythm: 'A permanent placement. Adarshh can confirm the best spot from your floor plan.'},
  {id: 'narayan-plants', title: 'Prayer to Lord Narayan and care for plants', kind: 'worship', triggers: [{number: 5}], how: 'Pray to Lord Narayan, water your plants, and help birds by giving them water and grain.', rhythm: 'Regularly, as you are able.'},
];
