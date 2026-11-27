import { useMemo } from "react"

/** Word-by-word reveal through staggered animation delays; reduced motion shows the text whole. */
export function RevealText({ text, lang }: { text: string; lang?: string }) {
  const words = useMemo(() => {
    let delay = 0
    return text
      .split(/\s+/)
      .filter(Boolean)
      .map((word, index) => {
        // Words repeat and never reorder, so position is the identity.
        const item = { key: `w${index}`, word, delay }
        delay += Math.min(46, 16 + word.length * 4)
        return item
      })
  }, [text])

  return (
    <p lang={lang} className="text-[17px] leading-[1.6] text-fg">
      {words.map(({ key, word, delay }, index) => (
        <span key={key}>
          <span
            className="inline-block animate-word"
            style={{ animationDelay: `${delay}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </p>
  )
}
