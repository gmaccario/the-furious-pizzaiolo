/**
 * Options read from the page address (handy for testing):
 *
 *   ?level=1        start in Rome          ?level=2        start in Milan
 *   ?level=3        start in Amsterdam     ?boss=3         Amsterdam's boss fight
 *   ?level=4        start in Paris         ?boss=4         Paris's boss fight
 *   ?level=5        start in Berlin        ?boss=5         Berlin's boss fight
 *   ?boss=1         Rome's boss fight      ?boss=2         Milan's boss fight
 *   ?level=2&boss   same as ?boss=2        ?lang=it        Italian (en / it)
 *   ?ending         watch the ending (after the last city)
 *   ?phone          phone layout and touch controls on a desktop (try it in the browser's phone preview)
 *
 * Levels can also be named: ?level=milan, ?boss=rome.
 */

const params = new URLSearchParams(location.search);

/** Level numbers and names as written in the address. Kept here so this file stays dependency-free. */
const LEVEL_IDS = ['rome', 'milan', 'amsterdam', 'paris', 'berlin'] as const;
type UrlLevel = (typeof LEVEL_IDS)[number];

function parseLevel(value: string | null): UrlLevel | undefined {
  if (!value) return undefined;
  const byNumber = LEVEL_IDS[Number(value) - 1];
  if (byNumber) return byNumber;
  return LEVEL_IDS.find((id) => id === value.toLowerCase());
}

export const URL_OPTIONS = {
  /** Level the game starts at (Rome when not given). */
  level: parseLevel(params.get('boss')) ?? parseLevel(params.get('level')) ?? 'rome',
  /** Skip the waves of the starting level and go straight to its boss. */
  skipToBoss: params.has('boss'),
  /** The address chose the level (testing): the saved game is neither offered nor changed. */
  fromAddress: params.has('level') || params.has('boss'),
  /** Straight to the ending. */
  ending: params.has('ending'),
  /** Act as a phone: touch controls from the start, even with a mouse. */
  phone: params.has('phone'),
  /** Language from ?lang, if any. */
  lang: params.get('lang'),
};
