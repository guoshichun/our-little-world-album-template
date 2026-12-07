import Link from "next/link";

export default function NotFound() {
  return <main className="loading-screen"><span className="eyebrow">A MISSING PAGE</span><h1 className="serif">这一页暂时找不到了</h1><p>记录可能已被移除，或链接已经改变。</p><Link className="action-button" href="/">回到首页</Link><Link className="text-link" href="/anniversaries">查看我们的纪念日</Link></main>;
}
