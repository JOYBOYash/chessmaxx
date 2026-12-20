import React, { createContext, useContext } from 'react';
import { DEFAULT_PIECE_SET_ID, type PieceSetId } from '../config/skins';

const PieceSetContext = createContext<PieceSetId>(DEFAULT_PIECE_SET_ID);

export const PieceSetProvider: React.FC<{
  value: PieceSetId;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <PieceSetContext.Provider value={value}>{children}</PieceSetContext.Provider>
);

export function usePieceSet(): PieceSetId {
  return useContext(PieceSetContext);
}
