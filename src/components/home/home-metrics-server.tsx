import { cacheLife } from "next/cache";

import { caller } from "@/trpc/server";

import { HomeMetrics } from "./home-metrics";

async function getHomeMetricsData() {
  "use cache";
  cacheLife("hours");

  return caller.home.getMetrics();
}

export async function HomeMetricsServer() {
  const data = await getHomeMetricsData();

  return (
    <HomeMetrics
      averageScore={data.averageScore}
      totalRoasts={data.totalRoasts}
    />
  );
}
