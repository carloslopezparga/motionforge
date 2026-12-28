import type { ReactNode } from "react";
import "../globals.css";
import { Document } from "../_components/Document";
import { siteMetadata, siteViewport } from "../site";

export const metadata = siteMetadata("es");
export const viewport = siteViewport;

export default function Layout({ children }: { children: ReactNode }) {
  return <Document lang="es">{children}</Document>;
}
