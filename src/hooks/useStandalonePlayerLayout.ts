import { useEffect } from "react";

/** Hides site chrome so the player map fills the window. */
export function useStandalonePlayerLayout(active: boolean) {
  useEffect(() => {
    if (!active) return;

    const header = document.querySelector("header");
    const main = document.querySelector("main");
    const prevHeaderDisplay = header?.style.display;
    const prevMainMaxWidth = main?.style.maxWidth;
    const prevMainPadding = main?.style.padding;
    const prevMainMargin = main?.style.margin;
    const prevBodyOverflow = document.body.style.overflow;

    if (header) header.style.display = "none";
    if (main) {
      main.style.maxWidth = "none";
      main.style.padding = "0";
      main.style.margin = "0";
    }
    document.body.style.overflow = "hidden";

    return () => {
      if (header) header.style.display = prevHeaderDisplay ?? "";
      if (main) {
        main.style.maxWidth = prevMainMaxWidth ?? "";
        main.style.padding = prevMainPadding ?? "";
        main.style.margin = prevMainMargin ?? "";
      }
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [active]);
}
