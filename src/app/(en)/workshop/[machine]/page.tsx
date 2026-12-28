import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MACHINES, MACHINE_IDS, machineBySlug } from "../../../../taller/machines";
import { MachinePage, machineMetadata } from "../../../../taller/maquina/page";

type Params = { params: Promise<{ machine: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return MACHINE_IDS.map((id) => ({ machine: MACHINES[id].slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const machine = machineBySlug((await params).machine);
  return machine ? machineMetadata("en", machine) : {};
}

export default async function MachineRoute({ params }: Params) {
  const machine = machineBySlug((await params).machine);
  if (!machine) notFound();
  return <MachinePage lang="en" machine={machine} />;
}
