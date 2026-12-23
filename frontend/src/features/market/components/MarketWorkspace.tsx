import type { ReactNode } from "react";

export function MarketWorkspace({ controls, children, details, mode }: {
  controls: ReactNode;
  children: ReactNode;
  details?: ReactNode;
  mode: "hypothetical" | "real" | "world";
}) {
  return (
    <main className={`workspace ${mode}`}>
      <aside>{controls}</aside>
      <article>{children}</article>
      {details}
    </main>
  );
}
