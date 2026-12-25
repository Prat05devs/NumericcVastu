/** A decorative border strip in one of the three supplied designs: small, floral or temple (src/heritage-bands.css). */
export default function HeritageBand({kind = 'small', className = ''}) {
  return <div className={`heritage-band heritage-band-${kind} ${className}`} aria-hidden="true"/>;
}
