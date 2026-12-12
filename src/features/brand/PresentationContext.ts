import { createContext, useContext } from "react";

/** Providers prepare underneath the intro; competition presentation waits. */
export const PresentationReadyContext = createContext(true);
export const usePresentationReady = () => useContext(PresentationReadyContext);
