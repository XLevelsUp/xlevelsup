// Article cards for /blog and "Keep reading": image, category, title, excerpt, date and reading time. Server component.
import Image from 'next/image';
import Link from 'next/link';
import { GRADIENT, HEADING } from '@/components/sections/landing';
import { formatBlogDate, type BlogCard } from '@/lib/blog';

export default function BlogCardGrid({ posts, priorityFirst = false }: { posts: BlogCard[]; priorityFirst?: boolean }) {
  return (
    <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {posts.map((p, i) => (
        <li key={p.slug}>
          <Link href={`/blog/${p.slug}`} className='group flex h-full flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#111119] transition-colors duration-500 hover:border-white/30'>
            <div className='relative aspect-[3/2] overflow-hidden bg-[#16161f]'>
              {p.image ? (
                <Image src={p.image.url} alt={p.image.alt} fill priority={priorityFirst && i === 0} sizes='(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw' className='object-cover transition-transform duration-700 group-hover:scale-[1.04]' />
              ) : (
                <span aria-hidden className='absolute inset-0' style={{ background: `radial-gradient(circle at 30% 30%, rgba(34,211,238,0.25), transparent 60%), radial-gradient(circle at 70% 70%, rgba(168,85,247,0.3), transparent 60%)` }} />
              )}
            </div>
            <div className='flex flex-1 flex-col p-5 md:p-6'>
              {p.category && (
                <span className='text-[12px] uppercase tracking-[0.22em] text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>{p.category.name}</span>
              )}
              <h3 className='mt-3 text-[clamp(1.2rem,1.6vw,1.4rem)] font-medium leading-snug tracking-[-0.025em] text-white' style={HEADING}>{p.title}</h3>
              {p.excerpt && <p className='mt-3 line-clamp-3 text-[15px] leading-relaxed text-white/60'>{p.excerpt}</p>}
              <p className='mt-auto pt-5 text-[13px] text-white/55'>
                <time dateTime={p.publishedAt}>{formatBlogDate(p.publishedAt)}</time> · {p.readingMinutes} min read
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
