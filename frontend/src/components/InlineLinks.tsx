/** Renders "[text](/link)" inside otherwise plain admin-written text. */
export function InlineLinks({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(((?:\/(?!\/)|https?:\/\/)[^)\s]*)\)$/);
        return link ? (
          <a key={i} href={link[2]} className="text-brand-400 hover:text-brand-300 underline">{link[1]}</a>
        ) : (
          part
        );
      })}
    </>
  );
}
