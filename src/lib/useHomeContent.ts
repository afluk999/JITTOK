"use client";

import { useEffect, useState } from "react";
import { defaultHomeContent, getHomeContent, type HomeContent } from "@/lib/contentService";

// The shop's saved settings. Shows the defaults until they arrive.
export function useHomeContent(): HomeContent {
  const [content, setContent] = useState(defaultHomeContent);
  useEffect(() => {
    let active = true;
    void getHomeContent().then((value) => { if (active) setContent(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return content;
}
