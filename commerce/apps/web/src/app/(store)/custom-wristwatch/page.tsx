import type {Metadata} from 'next';
import {SceneFrame, type SceneName} from '@/components/store/photos';
import {waLink, WhatsAppIcon} from '@/components/store/ui';
import {WatchRequestForm} from '@/components/store/WatchRequestForm';

export const metadata: Metadata = {title: 'Tailor-made numerology watch', description: 'A watch made to order around your birth numbers: dial colour, metal and first day of wearing, chosen after a personal consultation.', alternates: {canonical: '/custom-wristwatch'}, openGraph: {images: ['/shop/watch-gold-1080.webp']}};

const SAMPLES: [SceneName, string][] = [
  ['watch-gold', 'All gold tone, with a champagne, green or silver dial'],
  ['watch-two-tone', 'Silver and gold, with a silver or champagne dial'],
  ['watch-steel', 'Steel with a gold rim'],
  ['watch-green-dial', 'Silver and gold, with a deep green dial'],
  ['watch-silver-dial', 'Silver dial with Roman numerals'],
];
const STEPS = [
  ['Tell us about you', 'Send your date of birth, your budget and the look you like.'],
  ['Personal consultation', 'Adarshh’s team reads your numbers and suggests the dial colour, the metal and the day to begin wearing it.'],
  ['Your quotation', 'You get the price, the time it takes and the terms in writing. Nothing is charged before you accept.'],
  ['Made for you', 'We make the watch and send it to you, with a tracking number.'],
];

export default function CustomWatch() {
  return (
    <div className="w">
      <section className="section watches" aria-labelledby="watch-h">
        <div>
          <h1 className="disp" id="watch-h">A watch made around your numbers</h1>
          <p>Many people keep one lucky watch for the days that matter. Ours is made for one person: you. After a personal consultation we match the dial, the metal and the day you first wear it to your date of birth, for a fresh start and better times ahead.</p>
          <div className="row"><a className="btn" href="#request">Request yours</a><a className="btn wa" href={waLink('Namaste, I would like a watch made around my numbers. Please tell me how it works and the price.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask on WhatsApp</a></div>
          <p className="fine">Numerology is a traditional belief. We make each watch with care, and do not promise a result.</p>
        </div>
        <div className="watch-pair"><SceneFrame name="watch-gold" sizes="(max-width: 1020px) 50vw, 28vw" eager /><SceneFrame name="watch-green-dial" sizes="(max-width: 1020px) 50vw, 28vw" eager /></div>
      </section>

      <section className="section" aria-labelledby="samples-h">
        <div className="head"><h2 className="disp" id="samples-h">Sample watches</h2><p>Use these as a starting point. The one we make for you follows your own numbers.</p></div>
        <ul className="samples">{SAMPLES.map(([name, words]) => <li key={name}><SceneFrame name={name} sizes="(max-width: 700px) 70vw, 20vw" /><span>{words}</span></li>)}</ul>
      </section>

      <section className="section" aria-labelledby="how-h">
        <h2 className="disp" id="how-h">How it works</h2>
        <ol className="how">{STEPS.map(([title, words]) => <li key={title}><b>{title}</b><span>{words}</span></li>)}</ol>
      </section>

      <section className="section watch-form" id="request" aria-labelledby="request-h">
        <div><h2 className="disp" id="request-h">Request yours</h2><p>We read every request ourselves and reply with a written quotation.</p></div>
        <WatchRequestForm />
      </section>
    </div>
  );
}
