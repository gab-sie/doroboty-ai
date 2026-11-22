import type { JobCategory } from "@/features/jobs/types";
import type { Application, AssessmentArea, BriefDetails, State } from "./model";

/**
 * E01 simulation: proposes assessment areas from the role description and lists verbatim
 * candidate sentences per area. Matching is a local keyword heuristic, not a model call.
 * Fragments are always exact sentences from the source; nothing is paraphrased or scored.
 */

export const defaultAreas: Record<JobCategory, Omit<AssessmentArea, "id">[]> = {
  apply: [
    { name: "Zmiana procesu w zespole", ask: "Co zmienił(a) sam/-a, a co zespół?" },
    {
      name: "Sprawdzanie, czy ludzie korzystają ze zmiany",
      ask: "Jak sprawdzał(a) użycie i co z tego wynikło?",
    },
    { name: "Praca z użytkownikami", ask: "Z kim pracował(a) na co dzień?" },
  ],
  build: [
    { name: "Własny komponent lub integracja", ask: "Co zbudował(a) sam/-a, a co inne osoby?" },
    { name: "Sprawdzanie działania i jakości", ask: "Jak sprawdzał(a), że rozwiązanie działa?" },
    { name: "Utrzymanie rozwiązania", ask: "Kto utrzymuje rozwiązanie po wdrożeniu?" },
  ],
  lead: [
    { name: "Zakres decyzji i mandat", ask: "O czym decydował(a) sam/-a?" },
    { name: "Uzgodnienia z zespołami i sponsorem", ask: "Z kim uzgadniał(a) zakres i jak?" },
    { name: "Priorytety i kryteria wdrożenia", ask: "Jak ustalał(a) kolejność prac?" },
  ],
};

export function proposeAreas(category: JobCategory, project: string): AssessmentArea[] {
  const areas = defaultAreas[category].map((area, index) => ({ ...area, id: `area-${index + 1}` }));
  const firstSentence = splitSentences(project)[0];
  if (firstSentence) {
    areas.push({
      id: `area-${areas.length + 1}`,
      name: `Doświadczenie podobne do projektu: ${firstSentence.replace(/[.!?]$/, "")}`.slice(
        0,
        200,
      ),
      ask: "Przy jakim podobnym projekcie pracował(a) i co w nim robił(a) sam/-a?",
    });
  }
  return areas;
}

export const briefQuestions: Record<keyof BriefDetails, string> = {
  scope: "Jaki będzie zakres obowiązków na tym stanowisku?",
  tasks: "Jakiego rodzaju zadania ta osoba będzie wykonywać na co dzień?",
  context: "",
  access: "Do jakich danych, narzędzi i użytkowników ta osoba będzie mieć dostęp?",
  process: "Jak wygląda proces rekrutacji: z kim i w jakiej formie będą rozmowy, kiedy decyzja?",
};
export const categoryQuestion: Record<JobCategory, string> = {
  apply: "Jakiego procesu dotyczy praca i z jakimi użytkownikami ta osoba będzie pracować?",
  build: "Kto będzie korzystał z rozwiązania i kto je utrzymuje?",
  lead: "Co ta osoba będzie mogła decydować sama i z kim uzgadnia zakres?",
};
const offerHeadings: Record<keyof BriefDetails, string> = {
  scope: "Zakres obowiązków",
  tasks: "Na co dzień",
  context: "Z kim i nad czym pracujesz",
  access: "Dane, narzędzia i użytkownicy",
  process: "Jak wygląda rekrutacja",
};

/** Simulated AI draft: rearranges only what the recruiter wrote; never invents a project. */
export function draftOffer(
  title: string,
  mode: "short" | "detailed",
  short: string,
  details: BriefDetails,
): { summary: string; description: string } {
  if (mode === "short") {
    const body = short.trim();
    return {
      summary: splitSentences(body)[0]?.slice(0, 180) ?? title,
      description: `${title}\n\nO roli\n${body}`,
    };
  }
  const parts = (Object.keys(offerHeadings) as (keyof BriefDetails)[])
    .filter((key) => details[key]?.trim())
    .map((key) => `${offerHeadings[key]}\n${details[key]!.trim()}`);
  const lead = details.scope?.trim() || details.tasks?.trim() || title;
  return {
    summary: splitSentences(lead)[0]?.slice(0, 180) ?? title,
    description: [title, ...parts].join("\n\n"),
  };
}

export function splitSentences(value: string): string[] {
  return value
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ0-9„"])/u)
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

const stop = new Set(
  "oraz które który która jakie jakiego jakich czego przez przy jest było były może będzie osoba osoby sama sam/-a ta ten tego tym nad pod dla jako także albo czyli więcej".split(
    " ",
  ),
);
function stems(value: string): Set<string> {
  return new Set(
    value
      .toLocaleLowerCase("pl")
      .split(/[^a-ząćęłńóśźż]+/u)
      .filter((w) => w.length >= 5 && !stop.has(w))
      .map((w) => w.slice(0, 5)),
  );
}
const divisionOfWork =
  /(inn[aey] osob|zespół|zespołu|po stronie|należał|wykonał|robił|pisał|nie prowadził|razem z|wspólnie)/iu;

export type FragmentSource = "answer" | "cv" | "profile";
export const fragmentSourceLabels: Record<FragmentSource, string> = {
  answer: "Odpowiedź kandydata",
  cv: "CV",
  profile: "Profil kandydata",
};
export type Fragment = { source: FragmentSource; quote: string; context?: string };

/**
 * Returns at most one sentence per source (best match first). A sentence must share a word stem
 * with the area name; the interview question only breaks ties, so loose matches stay out.
 */
export function fragmentsForArea(
  area: Pick<AssessmentArea, "name" | "ask">,
  sources: Record<FragmentSource, string>,
): Fragment[] {
  const nameKeys = stems(area.name);
  const askKeys = stems(area.ask);
  const best: (Fragment & { score: number })[] = [];
  for (const source of Object.keys(sources) as FragmentSource[]) {
    const sentences = splitSentences(sources[source]);
    let top: (Fragment & { score: number }) | undefined;
    sentences.forEach((sentence, index) => {
      const words = [...stems(sentence)];
      const byName = words.filter((w) => nameKeys.has(w)).length;
      if (byName === 0) return;
      const score = byName * 2 + words.filter((w) => askKeys.has(w)).length;
      if (top && top.score >= score) return;
      const next = sentences[index + 1];
      top = {
        source,
        quote: sentence,
        context: next && divisionOfWork.test(next) ? next : undefined,
        score,
      };
    });
    if (top && !best.some((f) => f.quote === top!.quote)) best.push(top);
  }
  return best
    .sort((a, b) => b.score - a.score)
    .map(({ source, quote, context }) => ({ source, quote, context }));
}

export function candidateSources(
  state: State,
  application: Pick<Application, "candidateId" | "answer" | "cv">,
): Record<FragmentSource, string> {
  const person = state.people.find((x) => x.id === application.candidateId);
  return {
    answer: application.answer,
    cv: application.cv,
    profile: person ? `${person.headline}. ${person.bio}` : "",
  };
}

export function areaCoverage(
  state: State,
  application: Application,
  job: Pick<State["jobs"][number], "areas">,
): { described: number; total: number } | null {
  if (!job.areas?.length) return null;
  const sources = candidateSources(state, application);
  return {
    described: job.areas.filter((area) => fragmentsForArea(area, sources).length > 0).length,
    total: job.areas.length,
  };
}
