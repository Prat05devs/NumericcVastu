import {Fragment} from 'react';
import LocalizedContent from '../../i18n/LocalizedContent';
import {AREA_REMEDIES} from '../../data/remedyPieces';
import {store} from '../../data/shop';

/** Pieces from the crystal shop in the reports. lib/report/models/pieces.js chooses them for the chart. */
export const PieceLink = ({slug, children}) => <LocalizedContent><a href={`${store.url}products/${slug}`}>{children}</a></LocalizedContent>;
export const CHECK_FIRST = 'Ask Adarshh first: this number needs care in your chart.';

const REASON = {
  mulank: r => `Your Mulank ${r.number}`, bhagyank: r => `Your Bhagyank ${r.number}`,
  missing: r => `Missing number ${r.number}`, area: r => AREA_REMEDIES[r.area].label,
};
/** Each bead once, with every reason it was chosen. */
export function BeadTable({beads}) {
  return <LocalizedContent><table><thead><tr><th>Rudraksha</th><th>Chosen for</th><th>What it is worn for</th></tr></thead><tbody>{beads.map(b => <tr key={b.slug}><th scope="row"><PieceLink slug={b.slug}>{b.name}</PieceLink><br/>{b.deity}</th><td>{b.reasons.map((r, i) => <Fragment key={i}>{!!i && <br/>}{REASON[r.kind](r)}</Fragment>)}</td><td>{b.text}{b.review && <><br/><b>{CHECK_FIRST}</b></>}</td></tr>)}</tbody></table></LocalizedContent>;
}

/** All matched pieces: one to begin with, then those for each area of life and for the home. */
export function ShopPieces({pieces, mulank, areas = Object.keys(AREA_REMEDIES)}) {
  const {stone, bead} = pieces.own, home = pieces.directions.filter(d => d.focus && d.piece);
  return <LocalizedContent><>
    <p>These pieces come from our own crystal shop and were matched to your birth numbers. For every area we chose the piece whose number is friendly to your chart, and left out the ones whose number is difficult for you.</p>
    <h3>Begin with one piece</h3>
    <p>One piece that you wear or keep with attention does more than a shelf full of them. Begin with the stone or the bead of your birth number.</p>
    <table><thead><tr><th>Piece</th><th>Why it is yours</th><th>How to use it</th></tr></thead><tbody>
      <tr><th scope="row"><PieceLink slug={stone.slug}>{stone.name}</PieceLink></th><td>{`The stone of your Mulank ${mulank}`}</td><td>{stone.review ? CHECK_FIRST : 'Wear it daily, and take it off before you bathe.'}</td></tr>
      <tr><th scope="row"><PieceLink slug={bead.slug}>{bead.name}</PieceLink></th><td>{`The bead of your Mulank ${mulank}`}</td><td>{bead.review ? CHECK_FIRST : 'Put it on for the first time on a Monday morning, after prayer.'}</td></tr>
    </tbody></table>
    <h3>For each part of your life</h3>
    <table><thead><tr><th>For</th><th>Piece</th><th>How to use it</th></tr></thead><tbody>{areas.flatMap(area => pieces.areas[area].pieces.map((p, i) => <tr key={area + p.slug}><th scope="row">{i ? '' : AREA_REMEDIES[area].label}</th><td><PieceLink slug={p.slug}>{p.name}</PieceLink></td><td>{p.use}</td></tr>))}</tbody></table>
    <h3>For your home</h3>
    <table><thead><tr><th>Place</th><th>Piece</th><th>Why</th></tr></thead><tbody>
      {home.map(d => <tr key={d.number}><th scope="row">{d.direction}</th><td><PieceLink slug={d.piece.slug}>{d.piece.name}</PieceLink></td><td>{`This is the place of number ${d.number}, which your grid is missing.`}</td></tr>)}
      <tr><th scope="row">Living room</th><td><PieceLink slug={pieces.home.slug}>{pieces.home.name}</PieceLink></td><td>{pieces.home.use}</td></tr>
    </tbody></table>
    <p>Tap a name to see its photo and price in the shop.</p>
    <p><a href={`${store.url}shop-by/mulank/${mulank}`}>{`See every piece for Mulank ${mulank}`}</a></p>
    <p className="fr-note">Crystals, Rudraksha and yantras are traditional supports. They remind you of your effort; they do not replace it, and they do not guarantee a result.</p>
  </></LocalizedContent>;
}

/** Rudraksha and shop pieces in one chapter, for the shorter reports. */
export function PiecesChapter({report: r}) {
  return <LocalizedContent><>
    <h3>Your Rudraksha</h3><BeadTable beads={r.pieces.beads}/>
    <p>One bead is enough to begin with. Start with the first one, wear it for a few months, and add another only when you feel a need for it.</p>
    <h3>Your crystal pieces</h3><ShopPieces pieces={r.pieces} mulank={r.chart.mulank}/>
  </></LocalizedContent>;
}
