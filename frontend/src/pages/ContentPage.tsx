import { api, ApiError } from '@/lib/api';
import { useLoad } from '@/lib/use-load';
import { LoadError, Spinner } from '@/components/feedback';
import NotFoundPage from '@/pages/NotFoundPage';

export default function ContentPage({ slug }: { slug: string }) {
  const { data: page, error, loading, reload } = useLoad(() =>
    api.getPage(slug).catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    })
  );

  if (loading) return <Spinner />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!page) return <NotFoundPage />;
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-black text-white">{page.title}</h1>
      {/* Rendered by the server from Markdown with raw HTML and unsafe links removed. */}
      <div className="prose-page mt-6" dangerouslySetInnerHTML={{ __html: page.html }} />
    </article>
  );
}
