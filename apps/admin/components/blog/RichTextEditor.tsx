'use client';

/**
 * The article body editor (TipTap). Toolbar: headings, bold, italic, link,
 * lists, quote, divider, image, button, table, undo and redo. Reports HTML and
 * the editor document on every change; the server cleans the HTML again on
 * save (lib/blog/sanitize.ts), so nothing here is trusted.
 */

import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { useState } from 'react';
import { toast } from '@/lib/toast';
import Modal from '@/components/ui/Modal';
import { pickImageFile, uploadBlogImage } from './uploadImage';

export const BLOG_PROSE_CSS = `
.blog-prose { color: #e5e7eb; font-size: 16px; line-height: 1.75; }
.blog-prose:focus { outline: none; }
.blog-prose > * + * { margin-top: 0.9em; }
.blog-prose h2 { font-size: 1.6em; font-weight: 700; line-height: 1.25; color: #fff; margin-top: 1.4em; }
.blog-prose h3 { font-size: 1.25em; font-weight: 700; line-height: 1.3; color: #fff; margin-top: 1.2em; }
.blog-prose a { color: var(--cyan); text-decoration: underline; text-underline-offset: 3px; }
.blog-prose a.blog-button { display: inline-block; padding: 10px 22px; border-radius: 999px; background: #fff; color: #07070b; font-weight: 600; text-decoration: none; }
.blog-prose ul { list-style: disc; padding-left: 1.4em; }
.blog-prose ol { list-style: decimal; padding-left: 1.4em; }
.blog-prose li + li { margin-top: 0.3em; }
.blog-prose blockquote { border-left: 3px solid var(--cyan); padding-left: 1em; color: #cbd5e1; font-style: italic; }
.blog-prose hr { border: 0; border-top: 1px solid rgba(255,255,255,0.15); margin: 2em 0; }
.blog-prose img { max-width: 100%; height: auto; border-radius: 12px; }
.blog-prose img.ProseMirror-selectednode { outline: 2px solid var(--cyan); }
.blog-prose table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.blog-prose th, .blog-prose td { border: 1px solid rgba(255,255,255,0.15); padding: 8px 10px; vertical-align: top; }
.blog-prose th { background: rgba(255,255,255,0.05); font-weight: 600; text-align: left; }
.blog-prose .selectedCell { background: rgba(0,240,255,0.08); }
.blog-prose p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: #6b7280; float: left; height: 0; pointer-events: none; }
`;

function ToolButton({ label, onClick, active = false, disabled = false, children }: {
  label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      type='button'
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the text selection
      onClick={onClick}
      className={`grid h-8 min-w-8 place-items-center rounded-md px-1.5 text-[13px] font-semibold transition-colors disabled:opacity-30 ${
        active ? 'bg-[var(--cyan)]/15 text-[var(--cyan)]' : 'text-gray-300 hover:bg-white/10 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span aria-hidden className='mx-1 h-5 w-px bg-white/10' />;

function safeUrl(input: string | null): string | null {
  const url = input?.trim();
  if (!url) return null;
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(url)) return url;
  return `https://${url}`;
}

interface PromptField { name: string; label: string; placeholder?: string; initial?: string; hint?: string }
interface PromptRequest {
  title: string;
  fields: PromptField[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => void;
}

/** A small form in the app's Modal (window.prompt is banned in this codebase). */
function PromptModal({ request, onClose }: { request: PromptRequest | null; onClose: () => void }) {
  return (
    <Modal isOpen={request !== null} onClose={onClose} title={request?.title} maxWidthClassName='max-w-md'>
      {request && (
        <form
          className='space-y-4'
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const values = Object.fromEntries(request.fields.map((f) => [f.name, String(data.get(f.name) ?? '').trim()]));
            onClose();
            request.onSubmit(values);
          }}
        >
          {request.fields.map((f, i) => (
            <label key={f.name} className='block'>
              <span className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400'>{f.label}</span>
              <input
                name={f.name}
                defaultValue={f.initial}
                placeholder={f.placeholder}
                autoFocus={i === 0}
                className='w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-[var(--cyan)]/50 focus:outline-none'
              />
              {f.hint && <span className='mt-1 block text-[11px] text-gray-500'>{f.hint}</span>}
            </label>
          ))}
          <div className='flex justify-end gap-2 pt-2'>
            <button type='button' onClick={onClose} className='rounded-lg px-4 py-2 text-sm font-semibold text-gray-300 hover:bg-white/10'>Cancel</button>
            <button type='submit' className='rounded-lg bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] px-4 py-2 text-sm font-semibold text-white'>{request.submitLabel}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [uploading, setUploading] = useState(false);
  const [prompt, setPrompt] = useState<PromptRequest | null>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      link: e.isActive('link'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      table: e.isActive('table'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();

  const setLink = () => {
    const current = editor.getAttributes('link').href as string | undefined;
    setPrompt({
      title: current ? 'Edit link' : 'Add link',
      submitLabel: 'Save link',
      fields: [{ name: 'href', label: 'Link address', initial: current ?? '', placeholder: 'https://… or /contact', hint: 'Leave empty to remove the link.' }],
      onSubmit: ({ href: raw }) => {
        const href = safeUrl(raw);
        if (!href) return void c().extendMarkRange('link').unsetLink().run();
        c().extendMarkRange('link').setLink({ href }).run();
      },
    });
  };

  const insertButton = () => {
    setPrompt({
      title: 'Add button',
      submitLabel: 'Add button',
      fields: [
        { name: 'label', label: 'Button text', initial: 'Talk to us' },
        { name: 'href', label: 'Button link', initial: 'https://www.xlevelsup.com/contact' },
      ],
      onSubmit: ({ label, href: raw }) => {
        const href = safeUrl(raw);
        if (!label || !href) return void toast.error('A button needs both text and a link.');
        c().insertContent({ type: 'paragraph', content: [{ type: 'text', text: label, marks: [{ type: 'link', attrs: { href, class: 'blog-button' } }] }] }).run();
      },
    });
  };

  const insertImage = () => {
    setPrompt({
      title: 'Add image',
      submitLabel: 'Choose image…',
      fields: [{ name: 'alt', label: 'Alt text', placeholder: 'Describe the image for people who can’t see it', hint: 'JPG, PNG, WebP or AVIF, up to 5 MB.' }],
      onSubmit: ({ alt }) => {
        // Opened straight from the submit click, so the browser allows the file picker.
        void pickImageFile().then(async (file) => {
          if (!file) return;
          setUploading(true);
          try {
            const { url } = await uploadBlogImage(file);
            c().setImage({ src: url, alt }).run();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Image upload failed');
          } finally {
            setUploading(false);
          }
        });
      },
    });
  };

  return (
    <>
    <div className='sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-white/10 bg-[#111116] px-2 py-1.5'>
      <ToolButton label='Heading' active={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}>H2</ToolButton>
      <ToolButton label='Subheading' active={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}>H3</ToolButton>
      <Sep />
      <ToolButton label='Bold' active={s.bold} onClick={() => c().toggleBold().run()}><b>B</b></ToolButton>
      <ToolButton label='Italic' active={s.italic} onClick={() => c().toggleItalic().run()}><i>I</i></ToolButton>
      <ToolButton label='Link' active={s.link} onClick={setLink}>🔗</ToolButton>
      <Sep />
      <ToolButton label='Bulleted list' active={s.bullet} onClick={() => c().toggleBulletList().run()}>• List</ToolButton>
      <ToolButton label='Numbered list' active={s.ordered} onClick={() => c().toggleOrderedList().run()}>1. List</ToolButton>
      <ToolButton label='Quote' active={s.quote} onClick={() => c().toggleBlockquote().run()}>❝</ToolButton>
      <ToolButton label='Divider' onClick={() => c().setHorizontalRule().run()}>―</ToolButton>
      <Sep />
      <ToolButton label='Image' disabled={uploading} onClick={insertImage}>{uploading ? '…' : '🖼'}</ToolButton>
      <ToolButton label='Button' onClick={insertButton}>▭ Button</ToolButton>
      {s.table ? (
        <>
          <ToolButton label='Add row below' onClick={() => c().addRowAfter().run()}>+Row</ToolButton>
          <ToolButton label='Add column right' onClick={() => c().addColumnAfter().run()}>+Col</ToolButton>
          <ToolButton label='Delete row' onClick={() => c().deleteRow().run()}>−Row</ToolButton>
          <ToolButton label='Delete column' onClick={() => c().deleteColumn().run()}>−Col</ToolButton>
          <ToolButton label='Delete table' onClick={() => c().deleteTable().run()}>✕ Table</ToolButton>
        </>
      ) : (
        <ToolButton label='Table' onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>▦ Table</ToolButton>
      )}
      <Sep />
      <ToolButton label='Undo' disabled={!s.canUndo} onClick={() => c().undo().run()}>↶</ToolButton>
      <ToolButton label='Redo' disabled={!s.canRedo} onClick={() => c().redo().run()}>↷</ToolButton>
    </div>
    {/* Outside the sticky toolbar so it isn't trapped under the page header. */}
    <PromptModal request={prompt} onClose={() => setPrompt(null)} />
    </>
  );
}

export default function RichTextEditor({ initialContent, onChange }: {
  initialContent: JSONContent | string | null;
  onChange: (html: string, json: JSONContent, words: number) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        // Internal links stay in the same tab and are followed by search engines.
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { target: null, rel: null } },
      }),
      Image.configure({ inline: false }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder: 'Start writing the article…' }),
    ],
    content: initialContent ?? '',
    editorProps: { attributes: { class: 'blog-prose min-h-[420px] px-5 py-4', 'aria-label': 'Article body' } },
    onUpdate: ({ editor: e }) => {
      const text = e.getText().trim();
      onChange(e.getHTML(), e.getJSON(), text ? text.split(/\s+/).length : 0);
    },
  });

  return (
    <div className='overflow-hidden rounded-xl border border-white/10 bg-black/20 focus-within:border-[var(--cyan)]/40'>
      <style>{BLOG_PROSE_CSS}</style>
      {editor ? <Toolbar editor={editor} /> : <div className='h-[45px] border-b border-white/10' />}
      <EditorContent editor={editor} />
    </div>
  );
}
