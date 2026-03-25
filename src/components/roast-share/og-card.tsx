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

function getVerdictDotColor(verdict: string) {
  if (verdict === "share snapshot") {
    return "#71717a";
  }

  return "#f43f5e";
}

export function RoastShareOgCard({ roast }: RoastShareOgCardProps) {
  return (
    <div
      style={{
        alignItems: "center",
        background: "#09090b",
        color: "#fafafa",
        display: "flex",
        fontFamily: "Geist Mono, monospace",
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          maxWidth: 760,
          padding: "32px 24px",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: "#fafafa",
            display: "flex",
            fontSize: 18,
            gap: 10,
          }}
        >
          <span style={{ color: "#34d399", display: "flex" }}>&gt;</span>
          <span style={{ display: "flex" }}>devroast</span>
        </div>

        <div
          style={{
            alignItems: "flex-end",
            display: "flex",
            gap: 12,
            lineHeight: 0.82,
            marginTop: 4,
          }}
        >
          <span
            style={{
              color: "#f59e0b",
              display: "flex",
              fontSize: 168,
              fontWeight: 700,
              letterSpacing: "-0.08em",
            }}
          >
            {roast.scoreLabel}
          </span>
          <span
            style={{
              color: "#64748b",
              display: "flex",
              fontSize: 52,
              marginBottom: 18,
            }}
          >
            /10
          </span>
        </div>

        <div
          style={{
            alignItems: "center",
            color: "#fb7185",
            display: "flex",
            fontSize: 18,
            gap: 8,
          }}
        >
          <span
            style={{
              color: getVerdictDotColor(roast.verdict),
              display: "flex",
            }}
          >
            •
          </span>
          <span style={{ display: "flex" }}>{roast.verdict}</span>
        </div>

        <div
          style={{
            color: "#71717a",
            display: "flex",
            fontSize: 16,
            gap: 8,
          }}
        >
          <span
            style={{ display: "flex" }}
          >{`lang: ${roast.languageLabel}`}</span>
          <span style={{ display: "flex" }}>·</span>
          <span style={{ display: "flex" }}>{roast.lineCountLabel}</span>
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            justifyContent: "center",
            marginTop: 16,
            textAlign: "center",
          }}
        >
          <span
            style={{
              display: "flex",
              fontSize: 28,
              lineHeight: 1.5,
              maxWidth: 620,
            }}
          >
            {roast.verdictQuote}
          </span>
        </div>
      </div>
    </div>
  );
}
