import { usePostHog } from "@posthog/react";
import { stageLabels, type Application, type AreaRating, type Stage } from "./model";
import { usePrototype } from "./store";
import { candidateSources, fragmentSourceLabels, fragmentsForArea } from "./areas";

const stageTone: Record<Stage, "" | "sig" | "ink" | "off"> = {
  submitted: "",
  reviewed: "",
  interview_invited: "sig",
  first_conversation_held: "sig",
  continued: "ink",
  hired: "ink",
  rejected: "off",
  withdrawn: "off",
};

/** Do Roboty UI status: a small segment marker before the stage name (no badge). */
export function StageMarker({ stage }: { stage: Stage }) {
  const tone = stageTone[stage];
  return (
    <span className={`dr-status ${tone ? `dr-status--${tone}` : ""}`}>
      <i aria-hidden="true" />
      {stageLabels[stage]}
    </span>
  );
}

const ratingLabels: Record<AreaRating, string> = {
  fits: "Zgodne z oczekiwaniami",
  not: "Niewystarczające",
  ask: "Do weryfikacji",
};

/** E01 sheet: verbatim candidate fragments per recruiter area; never a score. */
export function AreaSheet({ application }: { application: Application }) {
  const { state, run } = usePrototype();
  const posthog = usePostHog();
  const configured = Boolean(
    import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
  );
  const job = state.jobs.find((x) => x.id === application.jobId);
  const areas = job?.areas ?? [];
  if (!areas.length)
    return (
      <>
        <h3>Obszary oceny</h3>
        <p className="dr-empty-note">
          Ta oferta nie ma jeszcze obszarów oceny. Dodasz je w edycji oferty, w sekcji „Co pomoże Ci
          ocenić kompetencje kandydatów?”. Fragmenty pojawią się też przy wcześniejszych
          zgłoszeniach.
        </p>
      </>
    );
  const sources = candidateSources(state, application);
  const ratings = application.areaRatings ?? {};
  return (
    <>
      <h3>Obszary oceny</h3>
      <p className="dr-hint">
        Dosłowne fragmenty zgłoszenia przy obszarach oceny wskazanych w ofercie. Portal ich nie
        ocenia. Fragmenty dobiera symulacja w prototypie.
      </p>
      <ol className="dr-sheet" aria-label="Obszary oceny">
        {areas.map((area, index) => {
          const fragments = fragmentsForArea(area, sources);
          const rating = ratings[area.id];
          return (
            <li key={area.id} className="dr-area" style={{ gridTemplateColumns: "auto 1fr" }}>
              <span className="dr-area__num" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h4 className="text-[15px]">{area.name}</h4>
                {new Set(fragments.map((f) => f.source)).size > 1 && (
                  <p className="dr-diff">
                    Ten obszar opisują różne źródła. Porównaj, czy mówią o tym samym zakresie pracy.
                  </p>
                )}
                {fragments.length ? (
                  fragments.map((f) => (
                    <div key={f.quote}>
                      <figure className="dr-fragment ph-no-capture">
                        <q>
                          <mark className="dr-hl">{f.quote}</mark>
                        </q>
                        <small>{fragmentSourceLabels[f.source]} · słowa kandydata</small>
                      </figure>
                      {f.context && (
                        <figure className="dr-fragment dr-fragment--context ph-no-capture">
                          <q>{f.context}</q>
                          <small>
                            {fragmentSourceLabels[f.source]} · podział pracy, zdanie obok
                          </small>
                        </figure>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="dr-empty-note">
                    Nie opisano w zgłoszeniu: do sprawdzenia na rozmowie.
                  </p>
                )}
                {area.ask && <p className="dr-hint mt-2">O co dopytać: {area.ask}</p>}
                <div className="dr-rating" role="group" aria-label={`Twoja ocena: ${area.name}`}>
                  Twoja ocena (opcjonalnie):
                  {(Object.keys(ratingLabels) as AreaRating[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="dr-chip"
                      aria-pressed={rating === value}
                      onClick={() => {
                        const nextRating = rating === value ? null : value;
                        if (
                          run({
                            type: "rate_area",
                            applicationId: application.id,
                            areaId: area.id,
                            rating: nextRating,
                          }) &&
                          configured
                        )
                          posthog.capture("assessment_area_rated", {
                            rating: nextRating ?? "cleared",
                          });
                      }}
                    >
                      {ratingLabels[value]}
                    </button>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
