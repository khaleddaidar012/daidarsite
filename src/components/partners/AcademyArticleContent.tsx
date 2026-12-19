
import React from 'react'

function inline(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((part,i) => part.startsWith('**') && part.endsWith('**')
    ? <strong key={i} className="font-bold text-slate-950 dark:text-white">{part.slice(2,-2)}</strong>
    : part.startsWith('`') && part.endsWith('`') ? <code key={i} dir="auto" className="rounded bg-slate-100 px-1 dark:bg-slate-800">{part.slice(1,-1)}</code> : part)
}

type Block = { kind: 'heading' | 'paragraph' | 'ordered' | 'unordered' | 'quote'; lines: string[]; level?: number }
export function articleBlocks(content: string): Block[] {
  const blocks: Block[] = []
  let pending: Block | undefined
  const flush = () => { if (pending) blocks.push(pending); pending = undefined }
  for (const raw of content.replace(/\r\n/g,'\n').split('\n')) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) { flush(); blocks.push({kind:'heading',lines:[heading[2]],level:heading[1].length}); continue }
    const ordered = /^\d+[.)]\s+(.+)$/.exec(line)
    const unordered = /^[-*+]\s+(.+)$/.exec(line)
    const quote = /^>\s*(.+)$/.exec(line)
    const kind = ordered ? 'ordered' : unordered ? 'unordered' : quote ? 'quote' : 'paragraph'
    if (pending?.kind !== kind) { flush(); pending = {kind,lines:[]} }
    pending!.lines.push((ordered||unordered||quote)?.[1] || line)
  }
  flush()
  return blocks
}
export function AcademyArticleContent({content, size='md'}: {content:string;size?:'sm'|'md'|'lg'}) {
  const font = size === 'sm' ? 'text-sm sm:text-base' : size === 'lg' ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
  return <div className={font+' space-y-5 leading-[1.95] break-words text-slate-700 dark:text-slate-200'}>
    {articleBlocks(content).map((block,i)=>{
      if(block.kind==='heading') return block.level===1||block.level===2
        ? <h3 key={i} className="mt-8 border-b border-slate-200 pb-3 text-xl font-black text-slate-950 dark:border-slate-700 dark:text-white sm:text-2xl">{inline(block.lines[0])}</h3>
        : <h4 key={i} className="mt-7 text-lg font-bold text-sky-800 dark:text-sky-300 sm:text-xl">{inline(block.lines[0])}</h4>
      if(block.kind==='ordered'||block.kind==='unordered'){
        const List=block.kind==='ordered'?'ol':'ul'
        return <List key={i} className={(block.kind==='ordered'?'list-decimal':'list-disc')+' space-y-3 ps-6 marker:font-bold marker:text-sky-700'}>{block.lines.map((line,j)=><li key={j} className="ps-1">{inline(line)}</li>)}</List>
      }
      if(block.kind==='quote')return <blockquote key={i} className="rounded-xl border-s-4 border-sky-500 bg-sky-50 p-4 dark:bg-sky-950">{inline(block.lines.join(' '))}</blockquote>
      return <p key={i} className="whitespace-pre-line">{inline(block.lines.join('\n'))}</p>
    })}
  </div>
}
