/**
 * Options read from the page address (handy for testing). Cities go by their English name:
 *
 *   ?level=rome        start in Rome          ?boss=rome         Rome's boss fight
 *   ?level=milan       start in Milan         ?boss=milan        Milan's boss fight
 *   ?level=amsterdam   start in Amsterdam     ?boss=amsterdam    Amsterdam's boss fight
 *   ?level=paris       start in Paris         ?boss=paris        Paris's boss fight
 *   ?level=berlin      start in Berlin        ?boss=berlin       Berlin's boss fight
 *   ?level=washington  start in Washington    ?boss=washington   Washington's boss fight
 *   ?level=datacenter  start in the datacenter ?boss=datacenter  The Algorithm (the finale)
 *   ?level=milan&boss  same as ?boss=milan    ?lang=it           Italian (en / it)
 *   ?ending            watch the ending (after the last city)
 *   ?phone             phone layout and touch controls on a desktop (try it in the browser's phone preview)
 */

const params = new URLSearchParams(location.search);

/** Level names as written in the address. Kept here so this file stays dependency-free. */
const LEVEL_IDS = ['rome', 'milan', 'amsterdam', 'paris', 'berlin', 'washington', 'datacenter'] as const;
type UrlLevel = (typeof LEVEL_IDS)[number];

function parseLevel(value: string | null): UrlLevel | undefined {
  if (!value) return undefined;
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
