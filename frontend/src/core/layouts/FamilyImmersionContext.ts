import { createContext } from 'react';

export interface FamilyImmersionContextValue {
  active: boolean;
  setActive: (active: boolean) => void;
}

const noImmersion = () => {};

export const FamilyImmersionContext = createContext<FamilyImmersionContextValue>({
  active: false,
  setActive: noImmersion,
});
