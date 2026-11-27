import {
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import type { ImageInput } from "../features/pipeline/types"
import { cx } from "../lib/format"
import { parseImageUrl, urlLabel, validateImageFile } from "../lib/image-input"
import { PaperclipIcon, XIcon } from "./icons"

interface Attachment {
  file: File
  previewUrl: string
}

interface ComposerProps {
  busy: boolean
  onSubmit: (input: ImageInput) => void
  onStop: () => void
  inputRef?: Ref<HTMLInputElement>
}

function firstImage(files: FileList | undefined | null): File | null {
  return (
    Array.from(files ?? []).find((file) => file.type.startsWith("image/")) ??
    null
  )
}

export function Composer({ busy, onSubmit, onStop, inputRef }: ComposerProps) {
  const [text, setText] = useState("")
  const [attachment, setAttachment] = useState<Attachment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachmentRef = useRef(attachment)
  const ids = { input: useId(), error: useId() }

  useEffect(() => {
    attachmentRef.current = attachment
  }, [attachment])

  // Prévia ainda não enviada é do composer; ao desmontar, libera a memória.
  useEffect(
    () => () => {
      if (attachmentRef.current)
        URL.revokeObjectURL(attachmentRef.current.previewUrl)
    },
    [],
  )

  function attach(file: File) {
    const problem = validateImageFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setAttachment((previous) => {
      if (previous) URL.revokeObjectURL(previous.previewUrl)
      return { file, previewUrl: URL.createObjectURL(file) }
    })
    setError(null)
  }

  function detach() {
    if (attachment) URL.revokeObjectURL(attachment.previewUrl)
    setAttachment(null)
  }

  const canSend = Boolean(attachment) || text.trim() !== ""

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // Enter durante o processamento não envia nem para: parar é só no botão.
    if (busy) return

    if (attachment) {
      onSubmit({
        kind: "file",
        file: attachment.file,
        previewUrl: attachment.previewUrl, // a partir daqui, quem revoga é o pipeline
        label: attachment.file.name,
      })
      setAttachment(null)
      setError(null)
      return
    }

    const parsed = parseImageUrl(text)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    onSubmit({
      kind: "url",
      url: parsed.value.href,
      label: urlLabel(parsed.value),
    })
    setText("")
    setError(null)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter que confirma uma composição de IME (acentos, CJK) não envia.
    if (event.key === "Enter" && event.nativeEvent.isComposing)
      event.preventDefault()
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const file = firstImage(event.clipboardData.files)
    if (file) {
      event.preventDefault()
      attach(file)
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault()
    if (!dragging) setDragging(true)
  }

  function handleDragLeave(event: DragEvent) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragging(false)
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    const file = firstImage(event.dataTransfer.files)
    if (file) {
      attach(file)
      return
    }
    // Imagem arrastada de outra aba chega como link.
    const link = event.dataTransfer
      .getData("text/uri-list")
      .split("\n")[0]
      ?.trim()
    if (link) {
      detach()
      setText(link)
      setError(null)
    }
  }

  return (
    <div className="w-full">
      <form
        noValidate
        onSubmit={handleSubmit}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-dragging={dragging}
        className="composer glass flex items-center gap-1.5 p-2"
      >
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          aria-label="Anexar imagem do computador"
          title="Anexar imagem"
          className="grid size-10 shrink-0 place-items-center rounded-full text-fg/64 transition-colors hover:bg-fg/8 hover:text-fg disabled:pointer-events-none disabled:opacity-40"
        >
          <PaperclipIcon />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) attach(file)
            event.target.value = ""
          }}
        />

        {attachment ? (
          <div className="flex min-w-0 flex-1 items-center gap-2.5 py-1">
            <img
              src={attachment.previewUrl}
              alt=""
              className="size-9 shrink-0 rounded-lg border border-fg/12 object-cover"
            />
            <span className="min-w-0 truncate text-[15px]">
              {attachment.file.name}
            </span>
            <button
              type="button"
              onClick={detach}
              aria-label={`Remover ${attachment.file.name}`}
              className="grid size-7 shrink-0 place-items-center rounded-full text-fg/64 hover:bg-fg/8 hover:text-fg"
            >
              <XIcon width={14} height={14} />
            </button>
          </div>
        ) : (
          <>
            <label htmlFor={ids.input} className="sr-only">
              Link da imagem
            </label>
            <input
              ref={inputRef}
              id={ids.input}
              type="url"
              inputMode="url"
              enterKeyHint="send"
              autoComplete="off"
              spellCheck={false}
              placeholder="Cole o link de uma imagem"
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                if (error) setError(null)
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? ids.error : undefined}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base placeholder:text-fg/40 focus-visible:outline-none"
            />
          </>
        )}

        <button
          type={busy ? "button" : "submit"}
          onClick={busy ? onStop : undefined}
          disabled={!busy && !canSend}
          aria-label={busy ? "Parar" : "Gerar legenda"}
          title={busy ? "Parar" : "Gerar legenda"}
          className={cx(
            "grid size-[46px] shrink-0 place-items-center rounded-full transition-[background-color,color,opacity] duration-300",
            busy
              ? "bg-rose text-ink"
              : "bg-fg text-ink disabled:bg-fg/12 disabled:text-fg/40",
          )}
        >
          <span className="send-glyph" data-stop={busy} />
        </button>
      </form>

      <p
        id={ids.error}
        role="alert"
        className={cx("px-5 text-sm text-danger", error ? "mt-2" : "sr-only")}
      >
        {error}
      </p>
    </div>
  )
}
