"use client";

import dynamic from "next/dynamic";

const SpaceBackground = dynamic(
  () => import("./space-background").then((module) => module.SpaceBackground),
  { ssr: false },
);

export default function SpaceLayer() {
  return <SpaceBackground />;
}
