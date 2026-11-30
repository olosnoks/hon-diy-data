/**
 * Compact tile metrics for F1 Live: on a short stage (a phone in landscape,
 * design height 640) three tile rows must fit a group, so the tiles shrink
 * (smaller value font, thinner sparkline, tighter padding).
 */
import { createContext, useContext } from 'react';

export const CompactContext = createContext(false);
export const useCompact = (): boolean => useContext(CompactContext);

/** How much larger than its base size a group draws its tiles (1 to MAX_SCALE): set per group from the room it has. */
export const TileScaleContext = createContext(1);
export const useTileScale = (): number => useContext(TileScaleContext);
