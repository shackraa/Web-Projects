import { useEffect } from "react";

export function PageTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = title ? `${title} · luron.ai Ops` : "luron.ai Ops";
  }, [title]);
  return null;
}
