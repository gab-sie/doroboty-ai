export function MatchScore({ score }: { score: number }) {
  return (
    <span className="match-score" aria-label={`Match Score ${score} na 100`}>
      Match Score <b>{score}</b>
      <span aria-hidden="true">/100</span>
    </span>
  );
}
