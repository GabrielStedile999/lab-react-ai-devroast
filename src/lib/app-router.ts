import { useRouter } from "next/navigation";

export const appRouter = {
  useRouter,
};

export function useAppRouter() {
  return appRouter.useRouter();
}
