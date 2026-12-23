import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cleanMarkdownHeaders } from '../utils/textCleanup';

interface MarkdownContentProps {
  content: string;
}

function getSafeHref(rawHref?: string): string | null {
  if (!rawHref) return null;
  try {
    const parsed = new URL(rawHref);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h3 className="mt-5 mb-2 text-[17px] font-semibold tracking-tight text-zinc-950 dark:text-white">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h3 className="mt-5 mb-2 text-[16px] font-semibold tracking-tight text-zinc-950 dark:text-white">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-4 mb-1.5 text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="my-2.5 leading-[1.7] text-zinc-700 dark:text-zinc-300">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-zinc-950 dark:text-white">
      {children}
    </strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => (
    <ul className="my-3 space-y-1.5 pl-5 list-disc marker:text-[#a278ea] text-zinc-700 dark:text-zinc-300">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 space-y-1.5 pl-5 list-decimal marker:text-zinc-400 text-zinc-700 dark:text-zinc-300 tabular-nums">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 text-[14.5px] leading-relaxed">
      {children}
    </blockquote>
  ),
  code: ({ children, className }) => {
    const isBlock = Boolean(className?.includes('language-'));
    if (isBlock) {
      return (
        <code className="block overflow-x-auto p-3.5 my-3 rounded-xl bg-zinc-100 dark:bg-zinc-900/80 text-[13px] font-[var(--font-mono)] text-zinc-800 dark:text-zinc-200 border border-zinc-200/70 dark:border-zinc-800">
          {children}
        </code>
      );
    }
    return (
      <code className="px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-[0.88em] font-[var(--font-mono)] text-zinc-800 dark:text-zinc-200">
        {children}
      </code>
    );
  },
  a: ({ href, children }) => {
    const safeHref = getSafeHref(href);
    if (!safeHref) return <span>{children}</span>;
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#6436c9] dark:text-[#c7a6fa] underline decoration-[#b388f7]/50 underline-offset-2 hover:decoration-[#b388f7]"
      >
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full text-left border-collapse text-[14px] tabular-nums">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead>
      {children}
    </thead>
  ),
  tr: ({ children }) => (
    <tr className="border-b border-zinc-100 dark:border-zinc-800/70 last:border-b-0">
      {children}
    </tr>
  ),
  th: ({ children }) => (
    <th className="py-2 pr-4 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap border-b border-zinc-200 dark:border-zinc-700/80">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="py-2.5 pr-4 text-zinc-700 dark:text-zinc-300">{children}</td>
  ),
  hr: () => <hr className="my-4 border-zinc-200/80 dark:border-zinc-800" />,
};

export function MarkdownContent({ content }: MarkdownContentProps) {
  // Remove headers Markdown crus (#, ##, ###) vindos acidentalmente de snippets antes de renderizar
  const sanitized = cleanMarkdownHeaders(content);

  return (
    <div className="text-[15.5px] break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {sanitized}
      </ReactMarkdown>
    </div>
  );
}
