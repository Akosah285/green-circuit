"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function getHash() {
  const hash = window.location.hash;
  try {
    return decodeURIComponent(hash);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    // A literal percent in a bookmark is not necessarily a percent-encoded byte.
    return hash;
  }
}

const getServerHash = () => null;

export function ProjectArrival({ slug }: { slug: string }) {
  // App Router can scroll to a fragment without updating the browser's :target.
  const hash = useSyncExternalStore<string | null>(subscribe, getHash, getServerHash);
  return (
    <span
      className="project-arrival"
      aria-hidden="true"
      data-arrived={hash === null ? undefined : hash === `#${slug}`}
    />
  );
}
