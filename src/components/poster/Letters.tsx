/**
 * A headline split into letters that drop into place one after another (see
 * [data-anim='letter'] in globals.css). Words never break across lines. Screen readers
 * get the plain text via the sr-only copy.
 *
 * `from` offsets the stagger, so a second line can carry on where the first one stopped.
 */
export function Letters({
  text,
  from = 0,
  baseDelay = 150,
  step = 28,
}: {
  text: string;
  from?: number;
  baseDelay?: number;
  step?: number;
}) {
  let i = from;
  const words = text.split(/(\s+)/);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) =>
          /^\s+$/.test(word) ? (
            ' '
          ) : (
            <span key={w} className="letters-word">
              {[...word].map((ch, c) => {
                const delay = baseDelay + i++ * step;
                return (
                  <span
                    key={c}
                    className="letters-char"
                    data-anim="letter"
                    style={{ animationDelay: `${delay}ms` }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          )
        )}
      </span>
    </>
  );
}

/** Number of letters Letters() animates, to chain a following line after it. */
export function letterCount(text: string): number {
  return [...text.replace(/\s+/g, '')].length;
}
