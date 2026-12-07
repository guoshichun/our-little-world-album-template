import type { ReactNode } from "react";

// Deliberately small formatting vocabulary. HTML, links, embeds and scripts stay text.
export function plainWriting(source: string) {
  return source.replace(/\*/g,"").replace(/^(#{1,3} |>\s?|- )/gm,"").trim();
}
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part,index)=>
    part.startsWith("**")&&part.endsWith("**")&&part.length>4
      ? <strong key={index}>{part.slice(2,-2)}</strong>
      : part.startsWith("*")&&part.endsWith("*")&&part.length>2
        ? <em key={index}>{part.slice(1,-1)}</em> : part);
}
export function RichText({source}:{source:string}) {
  const rows=source.replace(/\r\n?/g,"\n").split("\n"), blocks:ReactNode[]=[];
  let paragraph:string[]=[],bullets:string[]=[];
  const flushParagraph=()=>{if(paragraph.length){blocks.push(<p key={blocks.length}>{inline(paragraph.join("\n"))}</p>);paragraph=[];}};
  const flushBullets=()=>{if(bullets.length){blocks.push(<ul key={blocks.length}>{bullets.map((line,index)=><li key={index}>{inline(line)}</li>)}</ul>);bullets=[];}};
  for(const line of rows){
    const heading=/^(#{1,3}) (.*)$/.exec(line),quote=/^> ?(.*)$/.exec(line),bullet=/^- (.*)$/.exec(line);
    if(bullet){flushParagraph();bullets.push(bullet[1]);continue;}
    flushBullets();
    if(!line.trim()){flushParagraph();continue;}
    if(heading||quote){flushParagraph();const text=inline((heading??quote)![2]??quote![1]);blocks.push(heading?<h3 key={blocks.length}>{text}</h3>:<blockquote key={blocks.length}>{text}</blockquote>);}
    else paragraph.push(line);
  }
  flushParagraph();flushBullets();
  return <div className="writing-prose">{blocks.length?blocks:<p className="muted">这一页，还留着空白。</p>}</div>;
}
