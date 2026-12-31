"use client";

import dynamic from "next/dynamic";

const Prototype3D = dynamic(() => import("@/components/Prototype3D"), { ssr: false });

export default function Page() {
  return <Prototype3D />;
}
