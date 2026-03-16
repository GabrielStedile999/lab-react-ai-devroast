import { twMerge } from "tailwind-merge";

type ClassNameValue = false | null | string | undefined;

export function cn(...classNames: ClassNameValue[]) {
  return twMerge(classNames.filter(Boolean).join(" "));
}
