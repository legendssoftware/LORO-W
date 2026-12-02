import Link from 'next/link';
import { getBlogPostsSorted } from '@/lib/blog';
import { buildPageMetadata, PAGE_COPY } from '@/lib/seo';
import { BlogIndexHeading } from './blog-index-heading';

export const metadata = buildPageMetadata({
  segmentTitle: PAGE_COPY.blog.title,
  description: PAGE_COPY.blog.description,
  path: '/blog',
  indexable: true,
});

export default function BlogIndexPage() {
  const posts = getBlogPostsSorted();

  return (
    <div className="w-full text-center">
      <BlogIndexHeading />
      <ul className="w-full space-y-6 text-left">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              href={`/blog/${post.slug}`}
              className="group block rounded-xl border border-border bg-card p-5 hover:border-sky-400/50 transition-colors"
            >
              <time dateTime={post.publishedAt} className="text-xs text-muted-foreground">
                {post.publishedAt}
              </time>
              <h2 className="font-body text-lg text-foreground font-medium mt-1 group-hover:text-sky-600 dark:group-hover:text-sky-400">
                {post.title}
              </h2>
              <p className="font-body text-sm text-muted-foreground mt-2">{post.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
