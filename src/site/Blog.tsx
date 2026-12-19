import { useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import { Icon } from '../components/Icon';
import { Closing, PageHead, Reveal, usePageTitle } from './parts';
import { author, categories, formatDate, posts, readTime, type Post as PostData } from './posts';

/** A small piece of cover art for each post: its own thread, drawn from its name. */
export function Cover({ slug, large = false }: { slug: string; large?: boolean }) {
  let seed = [...slug].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const rand = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const points = Array.from({ length: 5 }, (_, i) => [20 + i * 90, 40 + rand() * 140] as const);
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const k = 30 + rand() * 40;
    d += ` C${a[0] + k} ${a[1] + (rand() - 0.5) * 120} ${b[0] - k} ${b[1] + (rand() - 0.5) * 120} ${b[0]} ${b[1]}`;
  }
  const id = `cover-${slug.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className={`cover ${large ? 'cover-large' : ''}`} style={{ '--hue': `${Math.round(rand() * 60)}deg` } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: 'var(--thread-a)' }} />
            <stop offset="1" style={{ stopColor: 'var(--thread-b)' }} />
          </linearGradient>
        </defs>
        <path d={d} className="cover-glow" stroke={`url(#${id})`} />
        <path d={d} className="cover-line" stroke={`url(#${id})`} />
        {[points[0], points[2], points[4]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 2 ? 6 : 4} className="cover-node" />)}
      </svg>
    </div>
  );
}

function Byline({ post, short = false }: { post: PostData; short?: boolean }) {
  return (
    <p className="byline">
      {!short && <><span className="avatar-sm">{author.initials}</span><span>{author.name}</span><span aria-hidden="true">·</span></>}
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>{readTime(post)}</span>
    </p>
  );
}

export function PostCard({ post, feature = false }: { post: PostData; feature?: boolean }) {
  return (
    <article className={`post-card ${feature ? 'post-card-feature' : ''}`}>
      <Cover slug={post.slug} large={feature} />
      <div className="post-card-text">
        <p className="post-cat">{post.category}</p>
        <h3 className="post-card-title"><Link to={`/blog/${post.slug}`} className="stretched">{post.title}</Link></h3>
        <p className="post-card-dek">{post.dek}</p>
        <Byline post={post} short={!feature} />
      </div>
    </article>
  );
}

export function Blog() {
  usePageTitle('Blog · Svaa');
  const [category, setCategory] = useState<string>('All');
  const shown = posts.filter((p) => category === 'All' || p.category === category);
  const [first, ...rest] = shown;
  return (
    <>
      <PageHead eyebrow="Blog" title={<>Notes on work that <em>doesn’t start neatly.</em></>}
        sub="Building Svaa in the open, and what we are learning about messy projects, ideas and coming back to work." />
      <section className="section section-tight" aria-label="Posts">
        <div className="filter-row" role="group" aria-label="Show posts about">
          {['All', ...categories].map((c) => (
            <button key={c} type="button" className="chip-choice" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        {first && <Reveal><PostCard post={first} feature /></Reveal>}
        {rest.length > 0 && (
          <div className="post-grid">
            {rest.map((post, i) => <Reveal key={post.slug} delay={i * 0.05}><PostCard post={post} /></Reveal>)}
          </div>
        )}
      </section>
      <Closing id="blog-closing" title={<>Try the ideas <em>on your own work.</em></>} sub="Svaa is free for your first three projects." />
    </>
  );
}

export function Post() {
  const { slug } = useParams();
  const post = posts.find((p) => p.slug === slug);
  usePageTitle(post ? `${post.title} · Svaa` : 'Post not found · Svaa');

  if (!post) {
    return (
      <PageHead eyebrow="Blog" title="We couldn’t find that post." sub="It may have moved, or the link may be incomplete.">
        <Link to="/blog" className="btn btn-glass btn-lg page-head-action"><Icon name="arrowLeft" size={16} /> All posts</Link>
      </PageHead>
    );
  }

  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 2);
  return (
    <>
      <article className="post" aria-labelledby="post-title">
        <header className="post-head">
          <Link to="/blog" className="back-link"><Icon name="arrowLeft" size={15} /> All posts</Link>
          <p className="post-cat">{post.category}</p>
          <h1 id="post-title" className="post-title">{post.title}</h1>
          <p className="post-dek">{post.dek}</p>
          <Byline post={post} />
        </header>
        <Cover slug={post.slug} large />
        <div className="post-body">
          {post.blocks.map((b, i) => {
            if ('h' in b) return <h2 key={i}>{b.h}</h2>;
            if ('list' in b) return <ul key={i}>{b.list.map((item) => <li key={item}>{item}</li>)}</ul>;
            if ('quote' in b) return <blockquote key={i}><p>{b.quote}</p></blockquote>;
            if ('tip' in b) return <p key={i} className="post-tip"><span className="post-tip-label"><Icon name="sparkles" size={13} /> In Svaa</span>{b.tip}</p>;
            return <p key={i}>{b.p}</p>;
          })}
        </div>
        <footer className="post-foot">
          <span className="avatar">{author.initials}</span>
          <span><b>{author.name}</b><br />{author.role}, Svaa</span>
        </footer>
      </article>
      <section className="section section-tight" aria-labelledby="more-title">
        <h2 id="more-title" className="more-title">Keep reading</h2>
        <div className="post-grid post-grid-two">{more.map((p) => <PostCard key={p.slug} post={p} />)}</div>
      </section>
      <Closing id="post-closing" title={<>Give your ideas <em>somewhere to land.</em></>} sub="Svaa is free for your first three projects." />
    </>
  );
}
