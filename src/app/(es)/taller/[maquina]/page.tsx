import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MACHINES, MACHINE_IDS, machineBySlug } from "../../../../taller/machines";
import { MachinePage, machineMetadata } from "../../../../taller/maquina/page";

type Params = { params: Promise<{ maquina: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return MACHINE_IDS.map((id) => ({ maquina: MACHINES[id].slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const machine = machineBySlug((await params).maquina);
  return machine ? machineMetadata("es", machine) : {};
}

export default async function Maquina({ params }: Params) {
  const machine = machineBySlug((await params).maquina);
  if (!machine) notFound();
  return <MachinePage lang="es" machine={machine} />;
}
