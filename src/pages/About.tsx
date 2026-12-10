import {
  BUSINESS,
  ABOUT_BUSINESS,
  ABOUT_VISION,
  ABOUT_STANDARDS,
  CATEGORIES,
  CATEGORY_IMAGES,
  smallPhoto,
} from '../content'

/* Three sample tags pinned beside the hero, one per kind of goods, each
   dyed at its foot in that category's colour. Decoration: the caption is
   the only part read out. */
const HERO_TAGS = [
  { id: 'textiles', short: 'Textiles' },
  { id: 'handicrafts', short: 'Crafts' },
  { id: 'agriculture-food', short: 'Food' },
] as const

export default function About() {
  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="shell about-hero__inner">
          <div className="about-hero__text">
            <p className="eyebrow eyebrow--bare">{ABOUT_BUSINESS.eyebrow}</p>
            <h1 className="about-hero__title">{ABOUT_BUSINESS.title}</h1>
            <p className="about-hero__lede">{ABOUT_BUSINESS.lede}</p>
          </div>
          <figure className="about-tags">
            <div className="about-tags__rack" aria-hidden="true">
              {HERO_TAGS.map(({ id, short }, i) => (
                <div className="about-tag" data-dye={id} key={id}>
                  <span className="about-tag__eyelet" />
                  <img src={smallPhoto(CATEGORY_IMAGES[id].src)} alt="" width={800} height={600} decoding="async" />
                  <span className="about-tag__docket">
                    <span>No. {String(i + 1).padStart(2, '0')}</span>
                    <span>{short}</span>
                  </span>
                </div>
              ))}
            </div>
            <figcaption className="about-tags__caption">Representative images, not photographs of supplier stock.</figcaption>
          </figure>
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

            {/* A dyer's shade card: the six categories we source, one dye each. */}
            <div className="shade-card reveal">
              <p className="shade-card__head"><span>Shade card</span><span>{CATEGORIES.length} categories</span></p>
              <ul className="shade-card__list">
                {CATEGORIES.map((c, i) => (
                  <li className="shade-card__band" data-dye={c.id} key={c.id}>
                    <span className="shade-card__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <span className="shade-card__name">{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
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
