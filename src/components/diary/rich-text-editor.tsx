"use client";

import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote, Underline } from "lucide-react";
import { useEffect, useRef } from "react";

type Command = "bold" | "italic" | "underline" | "insertUnorderedList" | "insertOrderedList" | "formatBlock";

/**
 * A deliberately small rich-text editor. Community `contenteditable` output is
 * sanitized again on the server (`lib/sanitize.ts`) before it is stored, so the
 * toolbar can stay simple without becoming an XSS vector.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "What happened today? What did they say? How did it feel?",
  minHeight = 280,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastValue = useRef(value);

  useEffect(() => {
    if (!ref.current) return;
    if (value !== lastValue.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
    lastValue.current = value;
  }, [value]);

  const exec = (command: Command, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    onChange(ref.current?.innerHTML ?? "");
  };

  const buttons = [
    { icon: Bold, label: "Bold", action: () => exec("bold") },
    { icon: Italic, label: "Italic", action: () => exec("italic") },
    { icon: Underline, label: "Underline", action: () => exec("underline") },
    { icon: Heading2, label: "Heading", action: () => exec("formatBlock", "<h2>") },
    { icon: List, label: "Bulleted list", action: () => exec("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", action: () => exec("insertOrderedList") },
    { icon: Quote, label: "Quote", action: () => exec("formatBlock", "<blockquote>") },
    {
      icon: Link2,
      label: "Link",
      action: () => {
        const url = window.prompt("Paste a link (https://…)");
        if (url && /^https?:\/\//i.test(url)) {
          document.execCommand("createLink", false, url);
        }
        onChange(ref.current?.innerHTML ?? "");
      },
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] focus-within:border-rose-300 focus-within:ring-2 focus-within:ring-rose-100 dark:focus-within:ring-rose-300/10">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-[var(--line)] bg-[var(--elevated)]/60 px-2 py-1.5">
        {buttons.map((button) => (
          <button
            key={button.label}
            type="button"
            title={button.label}
            aria-label={button.label}
            onMouseDown={(event) => {
              event.preventDefault();
              button.action();
            }}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-rose-100/70 hover:text-deeprose dark:hover:bg-white/5"
          >
            <button.icon className="size-4" />
          </button>
        ))}
        <span className="ml-auto pr-1 text-[10.5px] uppercase tracking-[0.14em] text-muted/70">autosaves</span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Diary content"
        data-placeholder={placeholder}
        onInput={(event) => onChange((event.target as HTMLDivElement).innerHTML)}
        onBlur={(event) => onChange((event.target as HTMLDivElement).innerHTML)}
        onPaste={(event) => {
          // Paste as plain text: keeps the stored HTML predictable and safe.
          event.preventDefault();
          const text = event.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className="diary-prose editor-surface max-w-none px-4 py-4 outline-none"
        style={{ minHeight }}
      />
    </div>
  );
}
