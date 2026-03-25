export interface RoastShareOgCardData {
  description: string;
  languageLabel: string;
  lineCountLabel: string;
  scoreLabel: string;
  shareSlug: string;
  verdict: string;
  verdictQuote: string;
}

interface RoastShareOgCardProps {
  roast: RoastShareOgCardData;
}

export function RoastShareOgCard({ roast }: RoastShareOgCardProps) {
  return (
    <div
      style={{
        background: "#09090b",
        color: "#fafafa",
        display: "flex",
        flexDirection: "column",
        fontFamily: "Geist Mono, monospace",
        height: "100%",
        padding: "42px 48px",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          color: "#a1a1aa",
          display: "flex",
          fontSize: 22,
          justifyContent: "space-between",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: 16 }}>
          <span style={{ color: "#fafafa", display: "flex" }}>&lt;/&gt;</span>
          <span style={{ color: "#fafafa", display: "flex" }}>devroast</span>
        </div>

        <span style={{ display: "flex" }}>public share</span>
      </div>

      <div
        style={{
          alignItems: "flex-end",
          display: "flex",
          gap: 32,
          marginTop: 44,
        }}
      >
        <div
          style={{
            alignItems: "flex-end",
            display: "flex",
            gap: 12,
            lineHeight: 0.88,
          }}
        >
          <span
            style={{
              display: "flex",
              fontSize: 212,
              fontWeight: 700,
              letterSpacing: "-0.1em",
            }}
          >
            {roast.scoreLabel}
          </span>
          <span
            style={{
              color: "#a1a1aa",
              display: "flex",
              fontSize: 54,
              marginBottom: 26,
            }}
          >
            /10
          </span>
        </div>

        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid #27272a",
            borderTop: "1px solid #27272a",
            display: "flex",
            flex: 1,
            justifyContent: "space-between",
            minHeight: 84,
            padding: "0 4px",
          }}
        >
          <span
            style={{
              color: "#71717a",
              display: "flex",
              fontSize: 18,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            verdict
          </span>
          <span
            style={{
              display: "flex",
              fontSize: 36,
              textTransform: "lowercase",
            }}
          >
            {roast.verdict}
          </span>
        </div>
      </div>

      <div
        style={{
          color: "#a1a1aa",
          display: "flex",
          fontSize: 20,
          gap: 18,
          letterSpacing: "0.08em",
          marginTop: 26,
          textTransform: "uppercase",
        }}
      >
        <span style={{ display: "flex" }}>{roast.languageLabel}</span>
        <span style={{ color: "#3f3f46", display: "flex" }}>/</span>
        <span style={{ display: "flex" }}>{roast.lineCountLabel}</span>
      </div>

      <div
        style={{
          alignItems: "center",
          display: "flex",
          flex: 1,
          justifyContent: "center",
          padding: "32px 72px 12px",
          textAlign: "center",
        }}
      >
        <span
          style={{
            display: "flex",
            fontSize: 46,
            lineHeight: 1.35,
            maxWidth: 860,
          }}
        >
          {roast.verdictQuote}
        </span>
      </div>
    </div>
  );
}
