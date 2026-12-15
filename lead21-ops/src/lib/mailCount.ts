import type { FellowMeta, MailLog } from "../data/seed";

/** Count mail log entries addressed to a fellow (email or name match). */
export function mailCountForFellow(
  mailLog: MailLog[],
  fellowName: string,
  email?: string,
): number {
  const emailLc = (email ?? "").toLocaleLowerCase("tr");
  const nameLc = fellowName.toLocaleLowerCase("tr");
  return mailLog.filter((m) =>
    m.to.some((t) => {
      const tl = t.toLocaleLowerCase("tr");
      return (emailLc && tl === emailLc) || tl.includes(nameLc);
    }),
  ).length;
}

export function mailCountLabel(n: number): string {
  if (n <= 0) return "0 mail";
  return `${n} gönderim`;
}

export function fellowEmail(
  fellows: FellowMeta[],
  name: string,
): string | undefined {
  return fellows.find((f) => f.name === name)?.email;
}
