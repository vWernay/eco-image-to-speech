import { useMemo } from "react"

/**
 * Texto que se escreve palavra por palavra. Todas as palavras entram no DOM
 * de uma vez (sem medir nem reservar espaço); só o atraso da animação muda.
 * Com movimento reduzido, a animação some e o texto aparece inteiro.
 */
export function RevealText({ text, lang }: { text: string; lang?: string }) {
  const words = useMemo(() => {
    let delay = 0
    return text
      .split(/\s+/)
      .filter(Boolean)
      .map((word, index) => {
        // A lista nunca reordena e palavras se repetem ("a cat and a dog"): a posição é a identidade.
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
