import {
  BUSINESS,
  ABOUT_BUSINESS,
  ABOUT_VISION,
  ABOUT_STANDARDS,
} from '../content'

export default function About() {

  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="shell about-hero__inner">
          <p className="eyebrow eyebrow--bare">{ABOUT_BUSINESS.eyebrow}</p>
          <h1 className="about-hero__title">{ABOUT_BUSINESS.title}</h1>
          <p className="about-hero__lede">{ABOUT_BUSINESS.lede}</p>
        </div>
      </section>

      <section className="about-vision" aria-labelledby="about-vision-title">
        <div className="shell">
          <div className="about-vision__grid">
            <figure className="about-vision__quote reveal">
              <h2 id="about-vision-title" className="about-vision__label">{ABOUT_VISION.title}</h2>
              <blockquote>
                <p className="about-vision__statement">{ABOUT_VISION.statement}</p>
                <p className="about-vision__body">{ABOUT_VISION.body}</p>
              </blockquote>
              <figcaption className="about-vision__sign">
                <span className="about-vision__name">{ABOUT_VISION.signedBy.name}</span>
                <span className="about-vision__role">{ABOUT_VISION.signedBy.role}, {BUSINESS.name}</span>
              </figcaption>
            </figure>

          </div>
        </div>
      </section>

      <section className="about-process">
        <div className="shell">
          <div className="about-process__head">
            <h2 className="about-process__title reveal">How we work</h2>
          </div>
          <div className="about-process__grid">
            {ABOUT_STANDARDS.map((std) => (
              <div key={std.num} className="about-process-card reveal">
                <span className="about-process-card__num" aria-hidden="true">{Number(std.num)}</span>
                <h3 className="about-process-card__title">{std.title}</h3>
                <p className="about-process-card__body">{std.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}
