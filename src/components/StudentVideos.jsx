'use client';
import LocalizedContent from '../i18n/LocalizedContent';

import {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowLeft, ArrowRight, Play, X} from 'lucide-react';
import {studentVideos} from '../data/media';

/**
 * Students talking about the course and their results, as a row of tall cards that scrolls sideways.
 * Modelled on Aceternity's Apple Cards Carousel, which the client chose in November 2026 (ui.aceternity.com/components/apple-cards-carousel):
 * cards rise in one after another, arrows step 300px and dim at either end, and pressing a card opens its video
 * over a blurred page. Escape, the close button or a click outside closes it and scrolls that card back into view.
 *
 * Shown with a note wherever it appears: these are individual experiences, never a promise of income
 * (ASCI expects that context with earnings stories).
 */
export default function StudentVideos({title = '', className = ''}) {
  const rail = useRef(null);
  const root = useRef(null);
  const [edges, setEdges] = useState({left: false, right: true});
  const [open, setOpen] = useState(null);
  const [inView, setInView] = useState(false);

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setEdges({left: el.scrollLeft > 1, right: el.scrollLeft < el.scrollWidth - el.clientWidth - 1});
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    // Play the entrance when the row first comes into view, not on page load far above it.
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setInView(true); io.disconnect(); } }, {threshold: 0.15});
    if (root.current) io.observe(root.current);
    return () => { window.removeEventListener('resize', measure); io.disconnect(); };
  }, [measure]);

  const scroll = (direction) => rail.current?.scrollBy({left: direction * 300, behavior: 'smooth'});

  const close = useCallback(() => {
    setOpen((index) => {
      const card = index === null ? null : rail.current?.querySelectorAll('.sv-card')[index];
      if (card && rail.current) {
        const left = card.offsetLeft - (rail.current.clientWidth - card.offsetWidth) / 2;
        rail.current.scrollTo({left, behavior: 'smooth'});
        card.focus({preventScroll: true});
      }
      return null;
    });
  }, []);

  return <LocalizedContent><div className={`sv ${className}`} ref={root}>
    {title && <h3 className="student-videos__title">{title}</h3>}
    <div className="sv__rail" ref={rail} onScroll={measure}>
      <ul>
        {studentVideos.map((v, i) => <motion.li key={v.src}
          initial={{opacity: 0, y: 20}}
          animate={inView ? {opacity: 1, y: 0, transition: {duration: 0.5, delay: 0.2 * Math.min(i, 5), ease: 'easeOut'}} : undefined}>
          <button type="button" className="sv-card" onClick={() => setOpen(i)} aria-haspopup="dialog" aria-label={`Play: ${v.title}`}>
            <BlurImage src={v.poster}/>
            <span className="sv-card__shade" aria-hidden="true"/>
            <span className="sv-card__text">
              <span className="sv-card__category"><span>Student feedback</span> · {v.minutes}</span>
              <span className="sv-card__title">{v.name ? <span translate="no">{v.name}</span> : 'Academy student'}</span>
            </span>
            <span className="sv-card__play" aria-hidden="true"><Play size={20} fill="currentColor"/></span>
          </button>
        </motion.li>)}
      </ul>
    </div>
    <div className="sv__arrows">
      <button type="button" className="sv__arrow" onClick={() => scroll(-1)} disabled={!edges.left} aria-label="Previous videos"><ArrowLeft size={20}/></button>
      <button type="button" className="sv__arrow" onClick={() => scroll(1)} disabled={!edges.right} aria-label="Next videos"><ArrowRight size={20}/></button>
    </div>
    <p className="student-videos__note">Individual experiences shared by students, in their own words. Results depend on each person’s effort, time and circumstances; the courses do not guarantee clients or income.</p>
    <VideoModal video={open === null ? null : studentVideos[open]} onClose={close}/>
  </div></LocalizedContent>;
}

/** The poster, blurred until it has loaded. */
function BlurImage({src}) {
  const ref = useRef(null);
  const [loading, setLoading] = useState(true);
  // A server-rendered image can finish loading before React attaches onLoad, so check once on mount too.
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setLoading(false); }, []);
  return <img ref={ref} className={`sv-card__img${loading ? ' is-loading' : ''}`} src={src} alt="" loading="lazy" decoding="async" onLoad={() => setLoading(false)}/>;
}

function VideoModal({video, onClose}) {
  const panel = useRef(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!video) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const outside = (e) => { if (panel.current && !panel.current.contains(e.target)) onClose(); };
    const {overflow} = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', outside);
    document.addEventListener('touchstart', outside);
    panel.current?.querySelector('.sv-modal__close')?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('touchstart', outside);
    };
  }, [video, onClose]);

  if (!mounted) return null;
  return createPortal(<AnimatePresence>
    {video && <div className="sv-modal" role="dialog" aria-modal="true" aria-label={video.title} key="sv-modal">
      <motion.div className="sv-modal__backdrop" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}/>
      <motion.div className="sv-modal__panel" ref={panel} initial={{opacity: 0, y: 24, scale: 0.98}} animate={{opacity: 1, y: 0, scale: 1}} exit={{opacity: 0, y: 12}} transition={{duration: 0.3, ease: 'easeOut'}}>
        <LocalizedContent>
          <button type="button" className="sv-modal__close" onClick={onClose} aria-label="Close video"><X size={18}/></button>
          <p className="sv-modal__category"><span>Student feedback</span> · {video.minutes}</p>
          <h3 className="sv-modal__title">{video.name ? <span translate="no">{video.name}</span> : 'Academy student'}</h3>
          <video className="sv-modal__video local-video__el" src={video.src} poster={video.poster} controls autoPlay playsInline aria-label={video.title}/>
        </LocalizedContent>
      </motion.div>
    </div>}
  </AnimatePresence>, document.body);
}
