/** Which side of a control sits against a neighbour, so its corners flatten there. */
export type JoinSide = 'start' | 'end' | 'both';

/**
 * The same along the block axis, for a stacked group: `block-start` is the top
 * edge in horizontal writing. Only `ss-button` draws these.
 */
export type BlockJoinSide = 'block-start' | 'block-end' | 'block-both';
