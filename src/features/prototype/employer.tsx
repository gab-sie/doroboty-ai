import { usePostHog } from "@posthog/react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { FormSelect } from "@/components/ui/form-select";
import {
  categoryLabels,
  functionLabels,
  remoteLabels,
  seniorityLabels,
  contractLabels,
} from "@/features/jobs/presentation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { JobCategory } from "@/features/jobs/types";
import { currentPerson, jobSchema, type AssessmentArea, type BriefDetails } from "./model";
import { briefQuestions, categoryQuestion, draftOffer, proposeAreas } from "./areas";
import { usePrototype } from "./store";
import { Field } from "./workspace";
import { Empty, NotFound, PageTitle } from "./shell";

export function EmployerJobs() {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const configured = Boolean(
    import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  );
  const person = currentPerson(state)!;
  const navigate = useNavigate();
  const jobs = state.jobs.filter((x) => x.companyId === person.companyId);
  return (
    <>
      <PageTitle
        action={
          <Link to="/app/oferty/nowa" className={buttonVariants()}>
            Dodaj ofertę
          </Link>
        }
      >
        Moje oferty
      </PageTitle>
      {jobs.length ? (
        <div className="dr-list">
          {jobs.map((job) => {
            const draft = job.publicationStatus !== "published";
            const count = state.applications.filter((x) => x.jobId === job.id).length;
            return (
              <article key={job.id} className="dr-row dr-row--actions">
                <div className="dr-row__who">
                  <b>
                    <Link className="hover:underline" to={`/app/oferty/${job.id}`}>
                      {job.title}
                    </Link>
                  </b>
                  <span className="dr-row__job">{categoryLabels[job.category]}</span>
                </div>
                <div className="dr-row__meta">
                  <span className={`dr-status ${draft ? "" : "dr-status--ink"}`}>
                    <i aria-hidden="true" />
                    {draft ? "Szkic" : "Opublikowana"}
                  </span>
                  <span>{draft ? "—" : `${count} ${count === 1 ? "aplikacja" : "aplikacji"}`}</span>
                  <span>
                    {job.areas?.length
                      ? `Obszary oceny: ${job.areas.length}`
                      : "Bez obszarów oceny"}
                  </span>
                </div>
                <div className="dr-row__actions">
                  <Link
                    to={`/app/oferty/${job.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Edytuj
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newId = crypto.randomUUID();
                      if (run({ type: "copy_job", jobId: job.id }, newId)) {
                        if (configured)
                          posthog.capture("job_copied", {
                            source_publication_status: job.publicationStatus,
                            assessment_area_count: job.areas?.length ?? 0,
                          });
                        navigate(`/app/oferty/${newId}`);
                      }
                    }}
                  >
                    Kopiuj
                  </Button>
                  {!draft && (
                    <Link
                      to={`/oferty/${job.slug}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      Zobacz ogłoszenie
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty>Nie masz jeszcze ofert. Dodaj pierwszą ofertę.</Empty>
      )}
      <p className="dr-note">
        „Kopiuj” tworzy szkic z tą samą treścią, opisem stanowiska, projektem i obszarami oceny, bez
        kandydatów. Zmień tylko to, co inne w nowej rekrutacji.
      </p>
    </>
  );
}
export function EmployerJobEditor() {
  const { id } = useParams();
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const configured = Boolean(
    import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  );
  const person = currentPerson(state)!;
  const navigate = useNavigate();
  const existing = state.jobs.find((x) => x.id === id && x.companyId === person.companyId);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [category, setCategory] = useState<JobCategory>(existing?.category ?? "apply");
  const [mode, setMode] = useState<"short" | "detailed">(existing?.briefMode ?? "short");
  const [source, setSource] = useState(existing?.sourceBrief ?? "");
  const [details, setDetails] = useState<BriefDetails>(existing?.briefDetails ?? {});
  const [project, setProject] = useState(existing?.project ?? "");
  const [projectVisible, setProjectVisible] = useState(existing?.projectVisible ?? true);
  const [summary, setSummary] = useState(existing?.summary ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [generated, setGenerated] = useState(existing?.generatedDescription ?? "");
  const [writing, setWriting] = useState(Boolean(existing?.description));
  const [areas, setAreas] = useState<AssessmentArea[]>(existing?.areas ?? []);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  if (id !== "nowa" && !existing) return <NotFound />;
  const applicationCount = existing
    ? state.applications.filter((x) => x.jobId === existing.id).length
    : 0;
  const briefText = mode === "short" ? source : Object.values(details).filter(Boolean).join("\n");
  const touch = () => {
    setApproved(false);
    setSaved("");
  };
  const setDetail = (key: keyof BriefDetails, value: string) => {
    setDetails({ ...details, [key]: value });
    touch();
  };
  function build(status: "published" | "draft", form: HTMLFormElement) {
    const data = new FormData(form);
    const newId = existing?.id ?? crypto.randomUUID();
    const location = String(data.get("location") ?? "").trim();
    return jobSchema.safeParse({
      id: newId,
      slug: existing?.slug ?? `oferta-${newId}`,
      companyId: person.companyId,
      title,
      summary,
      description,
      sourceBrief: source,
      generatedDescription: generated,
      briefMode: mode,
      briefDetails: details,
      project,
      projectVisible,
      areas: areas.filter((a) => a.name.trim()),
      category,
      function: data.get("function"),
      remoteStatus: data.get("remoteStatus"),
      locations: [location],
      seniority: data.get("seniority"),
      contract: data.get("contract"),
      salaryMin: data.get("salaryMin") ? Number(data.get("salaryMin")) : undefined,
      salaryMax: data.get("salaryMax") ? Number(data.get("salaryMax")) : undefined,
      salaryCurrency: existing?.salaryCurrency ?? "PLN",
      salaryPeriod: existing?.salaryPeriod ?? "month",
      salaryKind: existing?.salaryKind ?? "gross",
      coordinates: cityCoordinates[location.toLocaleLowerCase("pl")],
      publicationStatus: status,
      publishedAt:
        existing?.publicationStatus === "published"
          ? existing.publishedAt
          : new Date().toISOString(),
      expiryAt: existing?.expiryAt ?? "2099-12-31T23:59:59.000Z",
      verificationStatus: "employer_verified",
    });
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value ?? "publish";
    setError("");
    if (intent === "areas") {
      const parsed = build(
        existing!.publicationStatus === "published" ? "published" : "draft",
        e.currentTarget,
      );
      if (!parsed.success) return setError("Uzupełnij nazwy obszarów albo usuń puste.");
      if (run({ type: "publish", job: parsed.data }))
        setSaved(
          applicationCount
            ? `Zapisano obszary. Zaktualizowaliśmy fragmenty dla ${applicationCount} ${applicationCount === 1 ? "zgłoszenia" : "zgłoszeń"}.`
            : "Zapisano obszary.",
        );
      return;
    }
    if (intent === "draft") {
      if (title.trim().length < 3) return setError("Podaj nazwę stanowiska, żeby zapisać szkic.");
      const parsed = build("draft", e.currentTarget);
      if (!parsed.success) return setError("Sprawdź nazwę stanowiska, lokalizację i widełki.");
      if (run({ type: "publish", job: parsed.data })) {
        if (configured)
          posthog.capture("job_draft_saved", {
            is_update: Boolean(existing),
            job_category: parsed.data.category,
            assessment_area_count: parsed.data.areas?.length ?? 0,
          });
        navigate("/app/oferty");
      }
      return;
    }
    if (!approved) return setError("Zatwierdź treść oferty przed publikacją.");
    const parsed = build("published", e.currentTarget);
    if (!parsed.success)
      return setError(
        "Sprawdź formularz: nazwa stanowiska, lokalizacja, krótkie podsumowanie (min. 10 znaków), opis oferty (min. 30 znaków) i widełki wynagrodzenia.",
      );
    if (run({ type: "publish", job: parsed.data })) {
      if (configured)
        posthog.capture("job_published", {
          is_update: Boolean(existing),
          job_category: parsed.data.category,
          assessment_area_count: parsed.data.areas?.length ?? 0,
          has_project: Boolean(parsed.data.project?.trim()),
        });
      navigate("/app/oferty");
    }
  }
  const detailFields: [keyof BriefDetails, string, boolean][] = [
    ["scope", briefQuestions.scope, false],
    ["tasks", briefQuestions.tasks, false],
    ["context", categoryQuestion[category], false],
    ["access", briefQuestions.access, true],
    ["process", briefQuestions.process, true],
  ];
  return (
    <>
      <PageTitle>{existing ? "Edytuj ofertę" : "Nowa oferta"}</PageTitle>
      <form className="prototype-form ph-no-capture" onSubmit={save} noValidate>
        <Field label="Nazwa stanowiska">
          <Input
            required
            maxLength={200}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              touch();
            }}
          />
        </Field>
        <fieldset className="grid gap-2">
          <legend className="dr-legend">Kategoria roli</legend>
          <div className="dr-actions" role="radiogroup" aria-label="Kategoria roli">
            {(Object.keys(categoryLabels) as JobCategory[]).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={category === value}
                className="dr-chip"
                onClick={() => {
                  setCategory(value);
                  touch();
                }}
              >
                {categoryLabels[value]}
              </button>
            ))}
          </div>
        </fieldset>

        <section className="dr-box" aria-labelledby="brief-heading">
          <div>
            <h2 id="brief-heading">Opisz stanowisko</h2>
            <p className="dr-hint">
              Na tej podstawie możesz przygotować treść ogłoszenia i obszary oceny.
            </p>
          </div>
          <div className="dr-tabs" role="tablist" aria-label="Sposób opisu">
            {(
              [
                ["short", "Krótko", ""],
                ["detailed", "Szczegółowo", "ok. 5 minut"],
              ] as const
            ).map(([value, label, hint]) => (
              <button
                key={value}
                type="button"
                role="tab"
                className="dr-tab"
                aria-selected={mode === value}
                onClick={() => {
                  setMode(value);
                  touch();
                }}
              >
                {label}
                {hint && <small>{hint}</small>}
              </button>
            ))}
          </div>
          {mode === "short" ? (
            <Field label="Kogo szukasz i czym ta osoba będzie się zajmować?">
              <Textarea
                maxLength={12000}
                rows={4}
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  touch();
                }}
              />
            </Field>
          ) : (
            detailFields.map(([key, label, optional]) => (
              <Field key={key} label={optional ? `${label} (opcjonalnie)` : label}>
                <Textarea
                  maxLength={12000}
                  rows={3}
                  value={details[key] ?? ""}
                  onChange={(e) => setDetail(key, e.target.value)}
                />
              </Field>
            ))
          )}
          <div className="dr-box dr-box--project">
            <label className="field" htmlFor="project">
              <span>
                Od czego ta osoba zacznie?{" "}
                <span className="dr-hint-inline">(przykładowy projekt, opcjonalnie)</span>
              </span>
            </label>
            <p className="dr-hint" id="project-hint">
              Ta informacja najbardziej pomaga kandydatom wybrać właściwy przykład z doświadczenia.
              W ogłoszeniach z opisem projektu rozmowy częściej kończą się decyzją „kontynuujemy”
              (ok. 50% wobec 16% bez opisu). Nie musisz podawać nazw klientów ani danych firmy:
              wystarczy rodzaj problemu i to, co ma się zmienić. Jeśli nie znasz jeszcze konkretnego
              projektu, opisz typowy projekt w tej roli.
            </p>
            <Textarea
              id="project"
              aria-describedby="project-hint"
              maxLength={12000}
              rows={3}
              value={project}
              onChange={(e) => {
                setProject(e.target.value);
                touch();
              }}
            />
            <label className="flex items-center gap-3">
              <Checkbox
                checked={projectVisible}
                onCheckedChange={(value) => {
                  setProjectVisible(value);
                  touch();
                }}
                aria-label="Pokaż projekt w ogłoszeniu"
              />
              <span className="text-sm">
                Pokaż w ogłoszeniu. Odznacz, jeśli opis ma pomóc tylko Tobie w ustaleniu obszarów
                oceny.
              </span>
            </label>
          </div>
        </section>

        <section className="grid gap-4" aria-labelledby="content-heading">
          <div>
            <h2 id="content-heading">Treść ogłoszenia</h2>
            <p className="dr-hint">Tak zobaczą ją kandydaci. Wszystko możesz edytować.</p>
          </div>
          <div className="dr-actions">
            <Button
              type="button"
              variant="outline"
              disabled={briefText.trim().length < 20 || title.trim().length < 3}
              onClick={() => {
                const draft = draftOffer(title, mode, source, details);
                setGenerated(draft.description);
                setDescription(draft.description);
                setSummary(draft.summary);
                setWriting(true);
                touch();
                if (configured)
                  posthog.capture("job_content_generated", {
                    brief_mode: mode,
                    job_category: category,
                    has_project: Boolean(project.trim()),
                  });
              }}
            >
              Przygotuj treść z opisu (AI)
            </Button>
            {!writing && (
              <Button type="button" variant="outline" onClick={() => setWriting(true)}>
                Napiszę treść samodzielnie
              </Button>
            )}
          </div>
          {briefText.trim().length < 20 && (
            <p className="dr-hint">
              Treść z AI przygotujesz po opisaniu stanowiska (min. 20 znaków).
            </p>
          )}
          {writing && (
            <>
              <Field label="Krótkie podsumowanie">
                <Textarea
                  maxLength={12000}
                  rows={2}
                  value={summary}
                  onChange={(e) => {
                    setSummary(e.target.value);
                    touch();
                  }}
                />
              </Field>
              <Field label="Opis oferty">
                <Textarea
                  maxLength={12000}
                  rows={8}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    touch();
                  }}
                />
              </Field>
              <div className="field">
                <span>Od czego zaczniesz</span>
                {project.trim() && projectVisible ? (
                  <p className="dr-readonly">{project}</p>
                ) : (
                  <p className="dr-empty-note">
                    {project.trim()
                      ? "Projekt jest tylko dla Ciebie, więc nie pojawi się w ogłoszeniu."
                      : "Ogłoszenie nie ma opisu projektu. Dodaj go w opisie stanowiska."}
                  </p>
                )}
              </div>
            </>
          )}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["function", "Funkcja", functionLabels, existing?.function ?? "operations"],
              ["remoteStatus", "Tryb pracy", remoteLabels, existing?.remoteStatus ?? "hybrid"],
              ["seniority", "Poziom", seniorityLabels, existing?.seniority ?? "mid"],
              ["contract", "Umowa", contractLabels, existing?.contract ?? "employment"],
            ] as const
          ).map(([name, label, values, value]) => (
            <Field key={name} label={label}>
              <FormSelect
                name={name}
                ariaLabel={label}
                defaultValue={value}
                options={Object.entries(values).map(([value, label]) => ({ value, label }))}
              />
            </Field>
          ))}
          <Field label="Lokalizacja">
            <Input
              name="location"
              required
              maxLength={200}
              defaultValue={existing?.locations.join(" / ") ?? "Warszawa"}
            />
          </Field>
          <Field label="Wynagrodzenie od (PLN brutto / mies.)">
            <Input name="salaryMin" type="number" min="0" defaultValue={existing?.salaryMin} />
          </Field>
          <Field label="Wynagrodzenie do (PLN brutto / mies.)">
            <Input name="salaryMax" type="number" min="0" defaultValue={existing?.salaryMax} />
          </Field>
        </div>

        <AreasEditor
          areas={areas}
          onChange={(next) => {
            setAreas(next);
            setSaved("");
          }}
          onPropose={() => {
            setAreas(proposeAreas(category, project));
            setSaved("");
          }}
          canSaveSeparately={Boolean(existing)}
          saved={saved}
        />

        <section className="dr-section grid gap-4" aria-label="Publikacja">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={approved}
              onCheckedChange={setApproved}
              aria-label="Zatwierdzam treść oferty"
            />
            <span>Zatwierdzam treść oferty do publikacji.</span>
          </label>
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <div className="dr-actions">
            <Button type="submit" name="intent" value="draft" variant="outline">
              Zapisz na później
            </Button>
            <Button type="submit" name="intent" value="publish" disabled={!approved}>
              {existing?.publicationStatus === "published"
                ? "Zapisz i opublikuj"
                : "Opublikuj ofertę"}
            </Button>
          </div>
        </section>
      </form>
    </>
  );
}

const cityCoordinates: Record<string, { latitude: number; longitude: number }> = {
  warszawa: { latitude: 52.2297, longitude: 21.0122 },
  kraków: { latitude: 50.0647, longitude: 19.945 },
  wrocław: { latitude: 51.1079, longitude: 17.0385 },
  gdańsk: { latitude: 54.352, longitude: 18.6466 },
  poznań: { latitude: 52.4064, longitude: 16.9252 },
};

function AreasEditor({
  areas,
  onChange,
  onPropose,
  canSaveSeparately,
  saved,
}: {
  areas: AssessmentArea[];
  onChange: (areas: AssessmentArea[]) => void;
  onPropose: () => void;
  canSaveSeparately: boolean;
  saved: string;
}) {
  const update = (index: number, patch: Partial<AssessmentArea>) =>
    onChange(areas.map((a, i) => (i === index ? { ...a, ...patch } : a)));
  const move = (index: number, by: number) => {
    const next = [...areas];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };
  const nextId = () => {
    let n = areas.length + 1;
    while (areas.some((a) => a.id === `area-${n}`)) n++;
    return `area-${n}`;
  };
  return (
    <section className="dr-section grid gap-4" aria-labelledby="areas-heading">
      <div>
        <h2 id="areas-heading">
          Co pomoże Ci ocenić kompetencje kandydatów?
          <span className="dr-tag">widzisz tylko Ty</span>
        </h2>
        <p className="dr-hint">
          Wskaż obszary, na które chcesz zwrócić uwagę. Przy każdym kandydacie pokażemy fragmenty
          jego zgłoszenia, które ich dotyczą. Czy pasują, ocenisz Ty. Obszary możesz dodać lub
          zmienić w każdej chwili, także po publikacji.
        </p>
      </div>
      {areas.length === 0 ? (
        <div className="dr-actions">
          <Button type="button" variant="outline" onClick={onPropose}>
            Zaproponuj obszary z opisu stanowiska
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onChange([{ id: "area-1", name: "", ask: "" }])}
          >
            Dodaj własny obszar
          </Button>
        </div>
      ) : (
        <ol className="grid gap-3" aria-label="Obszary oceny">
          {areas.map((area, index) => (
            <li key={area.id} className="dr-area">
              <span className="dr-area__num" aria-hidden="true">
                {index + 1}
              </span>
              <div className="dr-area__fields">
                <input
                  className="dr-plain-input"
                  aria-label={`Obszar ${index + 1}: nazwa`}
                  placeholder="Nazwa obszaru"
                  maxLength={200}
                  value={area.name}
                  onChange={(e) => update(index, { name: e.target.value })}
                />
                <input
                  className="dr-plain-input dr-plain-input--ask"
                  aria-label={`Obszar ${index + 1}: o co dopytać na rozmowie`}
                  placeholder="O co dopytać na rozmowie"
                  maxLength={500}
                  value={area.ask}
                  onChange={(e) => update(index, { ask: e.target.value })}
                />
              </div>
              <div className="dr-area__tools">
                <button
                  type="button"
                  className="dr-icon-btn"
                  aria-label={`Przesuń obszar ${index + 1} wyżej`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  className="dr-icon-btn"
                  aria-label={`Przesuń obszar ${index + 1} niżej`}
                  disabled={index === areas.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  className="dr-icon-btn"
                  aria-label={`Usuń obszar ${index + 1}`}
                  onClick={() => onChange(areas.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {areas.length > 0 && (
        <div className="dr-actions">
          <Button
            type="button"
            variant="outline"
            disabled={areas.length >= 5}
            onClick={() => onChange([...areas, { id: nextId(), name: "", ask: "" }])}
          >
            <Plus /> Dodaj obszar
          </Button>
          <span className="dr-hint">3–5 obszarów, ważniejsze wyżej.</span>
        </div>
      )}
      <div className="dr-explain">
        <b>Czym to się różni od Match Score?</b>
        Match Score to automatyczny wynik 0–100: umiejętności 35%, zadania 30%, doświadczenie 20%,
        warunki pracy 15%. Obszary oceny niczego nie liczą: pokazują słowa kandydata przy tym, co
        jest ważne dla Ciebie, i zostawiają ocenę Tobie.
      </div>
      {canSaveSeparately && (
        <div className="dr-actions">
          <Button type="submit" name="intent" value="areas" variant="outline">
            Zapisz obszary
          </Button>
          {saved && (
            <p role="status" className="dr-alert dr-alert--ok">
              <span className="dr-knob dr-knob--ok" aria-hidden="true" />
              {saved}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
export function CompanyEditor() {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const configured = Boolean(
    import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  );
  const person = currentPerson(state)!;
  const company = state.companies.find((x) => x.id === person.companyId)!;
  const [message, setMessage] = useState("");
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (
      run({
        type: "company",
        name: String(data.get("name")),
        description: String(data.get("description")),
      })
    ) {
      if (configured) posthog.capture("company_profile_saved");
      setMessage("Dane firmy zostały zapisane.");
    }
  }
  return (
    <>
      <PageTitle>Twoja organizacja</PageTitle>
      <form className="prototype-panel prototype-form" onSubmit={save}>
        <Field label="Nazwa firmy">
          <Input name="name" required maxLength={200} defaultValue={company.name} />
        </Field>
        <Field label="Opis firmy">
          <Textarea name="description" maxLength={12000} defaultValue={company.description} />
        </Field>
        <Button type="submit">Zapisz dane firmy</Button>
        {message && <p role="status">{message}</p>}
        <Link className="text-[var(--gui-link)]" to={`/firmy/${company.slug}`}>
          Zobacz profil firmy
        </Link>
      </form>
    </>
  );
}
