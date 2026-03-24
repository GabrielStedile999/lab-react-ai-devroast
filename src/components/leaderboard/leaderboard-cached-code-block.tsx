import { cacheLife } from "next/cache";

import { CodeBlock } from "@/components/ui";
import { resolveCodeLanguage } from "@/lib/code-language";

interface LeaderboardCachedCodeBlockProps {
  className?: string;
  code: string;
  language: string;
}

export async function LeaderboardCachedCodeBlock({
  className,
  code,
  language,
}: LeaderboardCachedCodeBlockProps) {
  "use cache";
  cacheLife("hours");

  return (
    <CodeBlock
      className={className}
      code={code}
      lang={resolveCodeLanguage(language)}
    />
  );
}
