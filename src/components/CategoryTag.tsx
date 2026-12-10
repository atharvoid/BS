import type { CATEGORIES } from '../content'

type Category = (typeof CATEGORIES)[number]

/* A trade sample tag: undyed card with the eyelet end cut on the bias and
   the docket lines a sample room would write on it. Choosing the category dips the tag
   in its dye (the fill rises from the bottom; see .tag__dye in brief.css).
   Everything but the name and scope is decoration, so it is hidden from
   assistive technology: the checkbox label stays "Textiles & fabrics". */
export function CategoryTag({ item, index }: { item: Category; index: number }) {
  return (
    <>
      <span className="tag__body" aria-hidden="true">
        <span className="tag__paper">
          <span className="tag__dye" />
        </span>
      </span>
      <span className="tag__eyelet" aria-hidden="true" />
      <span className="tag__text">
        <span className="tag__docket" aria-hidden="true">
          <span>No. {String(index + 1).padStart(2, '0')}</span>
          <span>{item.hs}</span>
        </span>
        <span className="tag__name">{item.label}</span>
        <small className="tag__scope">{item.scope}</small>
      </span>
    </>
  )
}
