import { Image } from "@ecom/ui";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router";
import remarkGfm from "remark-gfm";
import { prefetchOnIntent } from "@/libs/remote-loaders.ts";

export interface AiMarkdownContentProps {
  content: string;
  onNavigate?: () => void;
}

function toInternalSpaPath(href: string): string | null {
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (typeof window === "undefined") return null;
  try {
    const parsed = new URL(href);
    return parsed.origin === window.location.origin
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : null;
  } catch {
    return null;
  }
}

function isSafeExternalUrl(href: string): boolean {
  return href.startsWith("https://") || href.startsWith("http://");
}

function isSafeImageSrc(src: string): boolean {
  return (
    src.startsWith("https://") ||
    src.startsWith("http://") ||
    (src.startsWith("/") && !src.startsWith("//"))
  );
}

export function AiMarkdownContent({
  content,
  onNavigate,
}: AiMarkdownContentProps) {
  const components: Components = {
    p: ({ children }) => (
      <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
    ),
    ul: ({ children }) => (
      <ul className="my-1.5 ml-4 list-disc space-y-1">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="my-1.5 ml-4 list-decimal space-y-1">{children}</ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    table: ({ children }) => (
      <div className="my-2 overflow-x-auto rounded-control border border-line bg-canvas">
        <table className="w-full border-collapse text-left text-xs">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-card text-ink-2 font-semibold">{children}</thead>
    ),
    th: ({ children }) => (
      <th className="border-b border-line px-2.5 py-1.5 whitespace-nowrap">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border-b border-line/60 px-2.5 py-1.5 align-top">
        {children}
      </td>
    ),
    code: ({ className, children }) => {
      const isCodeBlock = Boolean(className?.includes("language-"));
      return isCodeBlock ? (
        <pre className="my-2 overflow-x-auto rounded-control bg-canvas border border-line p-2.5 text-xs font-mono">
          <code>{children}</code>
        </pre>
      ) : (
        <code className="rounded bg-canvas px-1 py-0.5 text-[12px] font-mono text-brand">
          {children}
        </code>
      );
    },
    a: ({ href = "", children }) => {
      const internalPath = toInternalSpaPath(href);
      if (internalPath) {
        return (
          <Link
            to={internalPath}
            {...prefetchOnIntent(internalPath)}
            onClick={onNavigate}
            className="font-medium text-brand underline underline-offset-2 hover:opacity-80"
          >
            {children}
          </Link>
        );
      }
      if (!isSafeExternalUrl(href)) {
        return <span>{children}</span>;
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand underline underline-offset-2 hover:opacity-80"
        >
          {children}
        </a>
      );
    },
    img: ({ src = "", alt = "" }) => {
      if (!isSafeImageSrc(src)) return null;
      return (
        <Image
          src={src}
          alt={alt}
          className="my-2 max-h-44 w-auto rounded-control border border-line object-cover"
          fallback={null}
        />
      );
    },
  };

  return (
    <div className="text-[13.5px] text-ink break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
