import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
export function safeUrl(value: string) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function Markdown({ text }: { text: string }) {
  return <div className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={safeUrl} components={{
    a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>,
    // Provider content cannot request remote images or send background tracking requests.
    img: ({ alt }) => <span>{alt ? `[Imagen: ${alt}]` : '[Imagen omitida]'}</span>,
    pre: ({ children }) => <div className="code-block"><pre>{children}</pre></div>,
    table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
  }}>{text}</ReactMarkdown></div>;
}
