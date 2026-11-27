import { Fragment } from "react"
import { APP_NAME } from "./brand"

const HEADLINE_WORDS = "Que imagem você quer ouvir?".split(" ")

export function Greeting() {
  return (
    <section className="flex flex-col items-center justify-end px-4 pt-10 pb-8 text-center">
      <h1 className="max-w-[16ch] text-[clamp(34px,4.6vw,64px)] leading-[1.04] font-[640] tracking-[-0.05em]">
        {HEADLINE_WORDS.map((word, index) => (
          <Fragment key={word}>
            {/* Cada palavra sobe de dentro de uma caixa que a recorta. */}
            <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <span
                className="inline-block animate-rise"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {word}
              </span>
            </span>
            {index < HEADLINE_WORDS.length - 1 ? " " : null}
          </Fragment>
        ))}
      </h1>
      <p className="mt-5 max-w-[46ch] animate-sharpen text-[17px] leading-relaxed text-fg/64 [animation-delay:320ms]">
        O {APP_NAME} descreve a imagem aqui no seu navegador, traduz a legenda
        para o português e lê em voz alta.
      </p>
    </section>
  )
}
