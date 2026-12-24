export default function NotFoundPage({ title = 'Page not found', text = 'The page you are looking for does not exist or has moved.' }) {
  return (
    <div className="max-w-5xl mx-auto px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      <p className="text-slate-400 mt-2">{text}</p>
      <a href="/games" className="inline-block mt-6 text-brand-400 font-semibold hover:text-brand-300">
        ← Browse all games
      </a>
    </div>
  );
}
