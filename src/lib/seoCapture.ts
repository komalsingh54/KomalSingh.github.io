import { createContext } from "react";

export type PageMetadata = {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: "website" | "article";
  schema?: Record<string, unknown> | Array<Record<string, unknown>>;
};

// Build-time rendering collects the same metadata that the browser uses.
export const SeoCapture = createContext<{ metadata?: PageMetadata } | null>(null);