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

const panelStyle = {
  border: "1px solid rgba(250, 250, 250, 0.08)",
  borderRadius: 32,
  display: "flex",
} as const;

export function RoastShareOgCard({ roast }: RoastShareOgCardProps) {
  return (
    <div
      style={{
        alignItems: "stretch",
        background:
          "radial-gradient(circle at top left, rgba(244, 114, 182, 0.16), transparent 28%), radial-gradient(circle at top right, rgba(56, 189, 248, 0.16), transparent 24%), linear-gradient(180deg, #09090b 0%, #020617 100%)",
        color: "#fafafa",
        display: "flex",
        fontFamily: "Geist Mono, monospace",
        height: "100%",
        padding: 40,
        width: "100%",
      }}
    >
      <div
        style={{
          ...panelStyle,
          background: "rgba(5, 5, 5, 0.92)",
          boxShadow: "inset 0 1px 0 rgba(250, 250, 250, 0.06)",
          flex: 1,
          flexDirection: "column",
          gap: 28,
          padding: 40,
        }}
      >
        <div
          style={{
            alignItems: "center",
            display: "flex",
            fontSize: 24,
            justifyContent: "space-between",
            letterSpacing: "0.16em",
            textTransform: "uppercase",
          }}
        >
          <div style={{ display: "flex", gap: 14 }}>
            <span style={{ color: "#f472b6" }}>&lt;/&gt;</span>
            <span>devroast</span>
          </div>

          <span style={{ color: "#71717a", fontSize: 18 }}>public share</span>
        </div>

        <div
          style={{
            alignItems: "flex-end",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span
              style={{
                color: "#71717a",
                display: "flex",
                fontSize: 18,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              roast score
            </span>
            <div
              style={{
                display: "flex",
                fontSize: 180,
                fontWeight: 700,
                letterSpacing: "-0.08em",
                lineHeight: 0.9,
              }}
            >
              {roast.scoreLabel}
            </div>
          </div>

          <div
            style={{
              ...panelStyle,
              background: "rgba(250, 250, 250, 0.04)",
              flexDirection: "column",
              gap: 8,
              minWidth: 280,
              padding: 22,
            }}
          >
            <span
              style={{
                color: "#71717a",
                display: "flex",
                fontSize: 17,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
              }}
            >
              verdict
            </span>
            <span
              style={{
                display: "flex",
                fontSize: 38,
                textTransform: "lowercase",
              }}
            >
              {roast.verdict}
            </span>
            <span style={{ color: "#a1a1aa", display: "flex", fontSize: 18 }}>
              {`share // ${roast.shareSlug}`}
            </span>
          </div>
        </div>

        <div
          style={{
            ...panelStyle,
            background: "rgba(250, 250, 250, 0.03)",
            gap: 22,
            padding: "18px 22px",
          }}
        >
          <span style={{ color: "#d4d4d8", display: "flex", fontSize: 24 }}>
            {`lang // ${roast.languageLabel}`}
          </span>
          <span style={{ color: "#3f3f46", display: "flex", fontSize: 24 }}>
            +
          </span>
          <span style={{ color: "#d4d4d8", display: "flex", fontSize: 24 }}>
            {roast.lineCountLabel}
          </span>
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            flex: 1,
            justifyContent: "center",
            padding: "0 20px",
            textAlign: "center",
          }}
        >
          <span
            style={{
              display: "flex",
              fontSize: 42,
              lineHeight: 1.45,
              maxWidth: 900,
            }}
          >
            {roast.verdictQuote}
          </span>
        </div>

        <div
          style={{
            color: "#a1a1aa",
            display: "flex",
            fontSize: 20,
            lineHeight: 1.5,
            maxWidth: 820,
          }}
        >
          {roast.description}
        </div>
      </div>
    </div>
  );
}
