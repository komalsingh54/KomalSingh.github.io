import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { Routes, Route } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "../src/hooks/useTheme";
import { SeoCapture, type PageMetadata } from "../src/lib/seoCapture";
import Index from "../src/pages/Index";
import ProjectDetail from "../src/pages/ProjectDetail";
import InsightsIndex from "../src/pages/InsightsIndex";
import InsightDetail from "../src/pages/InsightDetail";
import PrivacyCookies from "../src/pages/PrivacyCookies";
import { projects } from "../src/data/projects";
import { insights } from "../src/data/insights";

export function renderPage(path: string) {
  let page: React.ReactElement;
  if (path === "/") page = <Index />;
  else if (path === "/insights") page = <InsightsIndex />;
  else if (path === "/privacy-cookies") page = <PrivacyCookies />;
  else if (projects.some(p => path === `/projects/${p.slug}`)) page = <ProjectDetail />;
  else if (insights.some(p => path === `/insights/${p.slug}`)) page = <InsightDetail />;
  else throw new Error(`Unsupported prerender path: ${path}`);

  // Routes supply params for detail pages just as in the interactive app.
  const capture: { metadata?: PageMetadata } = {};
  const html = renderToString(
    <SeoCapture.Provider value={capture}>
      <ThemeProvider><MotionConfig reducedMotion="always">
        <StaticRouter location={path}><PageRoute path={path} page={page} /></StaticRouter>
      </MotionConfig></ThemeProvider>
    </SeoCapture.Provider>,
  );
  if (!capture.metadata) throw new Error(`Missing metadata for ${path}`);
  return { html, metadata: capture.metadata };
}

function PageRoute({ path, page }: { path: string; page: React.ReactElement }) {
  const pattern = path.startsWith("/projects/") ? "/projects/:slug"
    : path.startsWith("/insights/") ? "/insights/:slug" : path;
  return <Routes><Route path={pattern} element={page} /></Routes>;
}