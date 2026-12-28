import { Link } from 'react-router-dom'
import { useCompactLayout } from '../components/useCompactLayout'
import { BUSINESS } from '../content'
import { SECTIONS } from '../privacy'

export default function Privacy() {
  const compact = useCompactLayout()

  return (
    <>
      <section className="page-hero page-hero--plain">
        <div className="shell page-hero__inner">
          <h1 className="page-hero__title">Privacy</h1>
          <p className="page-hero__lede">
            How the details you send through the enquiry form are used. There are no accounts or
            payments on this website.
          </p>
        </div>
      </section>

      <section className="privacy">
        <div className="shell">
          <div className="privacy__grid">
            <details className="privacy__toc reveal" open={!compact}>
              <summary>On this page</summary>
              <nav aria-label="On this page">
                <ul>
                  {SECTIONS.map(section => (
                    <li key={section.id}><Link to={`/privacy#${section.id}`}>{section.t}</Link></li>
                  ))}
                  <li><Link to="/privacy#contact">Contact</Link></li>
                </ul>
              </nav>
            </details>

            <div className="privacy__body">
              {SECTIONS.map((s, i) => (
                <article key={s.id} id={s.id} className="privacy__section reveal" style={{ ['--reveal-delay' as string]: `${i * 50}ms` }}>
                  <h2>
                    <span className="privacy__num">{String(i + 1).padStart(2, '0')}</span>
                    {s.t}
                  </h2>
                  {s.d.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </article>
              ))}

              <article id="contact" className="privacy__section privacy__section--contact reveal">
                <h2>
                  <span className="privacy__num">{String(SECTIONS.length + 1).padStart(2, '0')}</span>
                  Contact
                </h2>
                <p>Write to the business directly for anything relating to an enquiry:</p>
                <a href={`mailto:${BUSINESS.email}`} className="privacy__mail">
                  {BUSINESS.email}
                </a>
                <p className="small">
                  This notice describes current practice for this site. Where a third-party processor
                  is involved, its own privacy policy also applies to the data it handles.
                </p>
              </article>

              <div className="privacy__foot reveal">
                <Link to="/enquiry" className="tlink">
                  Return to the enquiry
                </Link>
                <Link to="/" className="tlink">
                  Back to the overview
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
