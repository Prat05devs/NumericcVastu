'use client';
import {useRef, useState} from 'react';
import {EditorContent, Node, mergeAttributes, useEditor, useEditorState, type Editor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import {TableKit} from '@tiptap/extension-table';
import {Placeholder} from '@tiptap/extensions';
import {Bold, Columns3, Heading2, Heading3, Heading4, ImagePlus, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Redo2, Rows3, Table2, Trash2, SquarePlay, Undo2} from 'lucide-react';
import {isSafeJournalHref, youtubeIdFrom} from '@sc/contracts';
import {compressImage, uploadFile} from '@/lib/upload';
import {toBlocks, toDoc} from './convert';
import {useJournal} from './store';

/** Uploaded images keep their storage key; pasted images without one are flagged and dropped on save. */
const JournalImage = Image.extend({
  addAttributes() {
    return {...this.parent?.(), objectKey: {default: null, parseHTML: (el) => el.getAttribute('data-object-key'), renderHTML: (a) => (a['objectKey'] ? {'data-object-key': a['objectKey']} : {})}};
  },
});

/** A YouTube video placed in the article; shown here as its thumbnail. */
const JournalVideo = Node.create({
  name: 'journalVideo', group: 'block', atom: true, draggable: true,
  addAttributes: () => ({youtubeId: {default: null, parseHTML: (el) => el.getAttribute('data-youtube-id')}}),
  parseHTML: () => [{tag: 'div[data-youtube-id]'}],
  renderHTML: ({HTMLAttributes}) => ['div', mergeAttributes({'data-youtube-id': HTMLAttributes['youtubeId'], class: 'jn-video'}),
    ['img', {src: `https://i.ytimg.com/vi/${HTMLAttributes['youtubeId']}/hqdefault.jpg`, alt: ''}], ['span', {}, 'YouTube video']],
});

const EXTENSIONS = [
  StarterKit.configure({heading: {levels: [2, 3, 4]}, code: false, codeBlock: false, strike: false, underline: false, horizontalRule: false,
    link: {openOnClick: false, autolink: true, defaultProtocol: 'https', isAllowedUri: (url) => isSafeJournalHref(url)}}),
  JournalImage, JournalVideo, TableKit.configure({table: {resizable: false}}),
  Placeholder.configure({placeholder: 'Start writing… Paste from Google Docs or Word and the headings, bold text and lists come with it.'}),
];

/** Added after an inserted image or video, so typing continues below it instead of replacing it. */
const AFTER = {type: 'paragraph'};

/** Pasted documents often use H1 for the title and H5/H6 for small headings; fold them into the levels a post uses. */
const foldHeadings = (html: string) => html.replace(/<(\/?)h1\b/gi, '<$1h2').replace(/<(\/?)h[56]\b/gi, '<$1h4');

export default function RichEditor() {
  const post = useJournal((s) => s.post!);
  const update = useJournal((s) => s.update);
  const editor = useEditor({
    extensions: EXTENSIONS, immediatelyRender: false,
    content: toDoc(post.blocks),
    editorProps: {attributes: {class: 'jn-prose', 'aria-label': 'Article text'}, transformPastedHTML: foldHeadings},
    onUpdate: ({editor: e}) => update({blocks: toBlocks(e.getJSON())}),
  }, [post.id]);
  if (!editor) return <div className="jn-editor jn-prose muted">Loading the editor…</div>;
  return <div className="jn-editor">
    <Toolbar editor={editor} postId={post.id}/>
    <EditorContent editor={editor}/>
    <ImageDetails editor={editor}/>
  </div>;
}

function Btn({on, label, icon: Icon, onClick, disabled}: {on?: boolean; label: string; icon: typeof Bold; onClick: () => void; disabled?: boolean}) {
  // mousedown is cancelled so the text keeps focus and selection while a button is clicked.
  return <button type="button" className={`jn-tool${on ? ' is-on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={onClick} disabled={disabled} aria-pressed={on} title={label} aria-label={label}><Icon size={17}/></button>;
}

function Toolbar({editor, postId}: {editor: Editor; postId: string}) {
  const s = useEditorState({editor, selector: ({editor: e}) => ({
    block: e.isActive('heading', {level: 2}) ? 'h2' : e.isActive('heading', {level: 3}) ? 'h3' : e.isActive('heading', {level: 4}) ? 'h4' : 'p',
    bold: e.isActive('bold'), italic: e.isActive('italic'), link: e.isActive('link'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'),
    quote: e.isActive('blockquote'), table: e.isActive('table'), undo: e.can().undo(), redo: e.can().redo(),
  })});
  const [linkOpen, setLinkOpen] = useState(false);
  const [uploading, setUploading] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const run = () => editor.chain().focus();

  async function addImage(f: File | undefined) {
    if (!f) return;
    setUploading('Uploading image…');
    const {blob, type} = await compressImage(f);
    const up = await uploadFile(`/admin/journal/${postId}/media/presign`, blob, type);
    setUploading('error' in up ? up.error : '');
    if ('error' in up) return;
    run().insertContent([{type: 'image', attrs: {src: up.publicUrl ?? '', alt: '', title: '', objectKey: up.objectKey}}, AFTER]).run();
  }
  function addVideo() {
    const id = youtubeIdFrom(window.prompt('Paste the YouTube link') ?? '');
    if (id) run().insertContent([{type: 'journalVideo', attrs: {youtubeId: id}}, AFTER]).run();
    else setUploading('That is not a YouTube link.');
  }

  return <div className="jn-toolbar" role="toolbar" aria-label="Formatting">
    <div className="jn-toolgroup">
      <Btn on={s.block === 'p'} label="Normal text" icon={Pilcrow} onClick={() => run().setParagraph().run()}/>
      <Btn on={s.block === 'h2'} label="Heading (H2)" icon={Heading2} onClick={() => run().toggleHeading({level: 2}).run()}/>
      <Btn on={s.block === 'h3'} label="Sub-heading (H3)" icon={Heading3} onClick={() => run().toggleHeading({level: 3}).run()}/>
      <Btn on={s.block === 'h4'} label="Small heading (H4)" icon={Heading4} onClick={() => run().toggleHeading({level: 4}).run()}/>
    </div>
    <div className="jn-toolgroup">
      <Btn on={s.bold} label="Bold (Ctrl/⌘ B)" icon={Bold} onClick={() => run().toggleBold().run()}/>
      <Btn on={s.italic} label="Italic (Ctrl/⌘ I)" icon={Italic} onClick={() => run().toggleItalic().run()}/>
      <Btn on={s.link || linkOpen} label="Link" icon={Link2} onClick={() => setLinkOpen((o) => !o)}/>
    </div>
    <div className="jn-toolgroup">
      <Btn on={s.bullet} label="Bulleted list" icon={List} onClick={() => run().toggleBulletList().run()}/>
      <Btn on={s.ordered} label="Numbered list" icon={ListOrdered} onClick={() => run().toggleOrderedList().run()}/>
      <Btn on={s.quote} label="Highlighted note / quote" icon={Quote} onClick={() => run().toggleBlockquote().run()}/>
    </div>
    <div className="jn-toolgroup">
      <Btn label="Add image" icon={ImagePlus} onClick={() => file.current?.click()}/>
      <Btn label="Add YouTube video" icon={SquarePlay} onClick={addVideo}/>
      <Btn on={s.table} label="Add table" icon={Table2} onClick={() => run().insertTable({rows: 3, cols: 3, withHeaderRow: true}).run()}/>
      {s.table && <>
        <Btn label="Add row" icon={Rows3} onClick={() => run().addRowAfter().run()}/>
        <Btn label="Add column" icon={Columns3} onClick={() => run().addColumnAfter().run()}/>
        <Btn label="Delete row" icon={Trash2} onClick={() => run().deleteRow().run()}/>
        <button type="button" className="jn-tool jn-tool--text" onMouseDown={(e) => e.preventDefault()} onClick={() => run().deleteTable().run()}>Delete table</button>
      </>}
    </div>
    <div className="jn-toolgroup">
      <Btn label="Undo" icon={Undo2} onClick={() => run().undo().run()} disabled={!s.undo}/>
      <Btn label="Redo" icon={Redo2} onClick={() => run().redo().run()} disabled={!s.redo}/>
    </div>
    <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { void addImage(e.target.files?.[0]); e.target.value = ''; }}/>
    {uploading && <p className="small muted jn-toolnote" role="status">{uploading}</p>}
    {linkOpen && <LinkBar editor={editor} onClose={() => setLinkOpen(false)}/>}
  </div>;
}

function LinkBar({editor, onClose}: {editor: Editor; onClose: () => void}) {
  const [href, setHref] = useState(String(editor.getAttributes('link')['href'] ?? ''));
  const valid = isSafeJournalHref(href.trim());
  // After linking, the cursor moves to the end of the link so the next key press does not replace the linked text.
  const apply = () => { if (valid) editor.chain().focus().extendMarkRange('link').setLink({href: href.trim()}).setTextSelection(editor.state.selection.to).run(); onClose(); };
  return <div className="jn-linkbar">
    <input autoFocus value={href} onChange={(e) => setHref(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } if (e.key === 'Escape') onClose(); }}
      placeholder="/courses or https://…" aria-label="Link address"/>
    <button type="button" className="btn small" onClick={apply} disabled={!valid}>Apply</button>
    <button type="button" className="btn small ghost" onClick={() => { editor.chain().focus().unsetLink().run(); onClose(); }}>Remove link</button>
    <span className="small muted">Link other pages on the site with /path, e.g. /courses or /numerology-calculator.</span>
  </div>;
}

/** Alt text and caption for the selected image. */
function ImageDetails({editor}: {editor: Editor}) {
  const img = useEditorState({editor, selector: ({editor: e}) => (e.isActive('image') ? e.getAttributes('image') as {alt?: string; title?: string; objectKey?: string} : null)});
  if (!img) return null;
  const set = (attrs: Record<string, string>) => editor.chain().updateAttributes('image', attrs).run();
  return <div className="jn-imagebar">
    {!img.objectKey && <p className="alert bad small">This image was pasted, not uploaded, so it will be removed when you save. Use the image button to upload it.</p>}
    <label className="field">Alt text (what the image shows, for Google and screen readers)<input value={img.alt ?? ''} onChange={(e) => set({alt: e.target.value})} placeholder="e.g. Adarshh Panndey teaching a Lo Shu grid class"/></label>
    <label className="field">Caption (optional, shown under the image)<input value={img.title ?? ''} onChange={(e) => set({title: e.target.value})}/></label>
  </div>;
}
