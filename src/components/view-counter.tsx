// src/components/view-counter.tsx
// NY FIL (kopieret fra FiskoMan). Tæller én visning af artiklen pr. browser-session (køres i browseren, så robotter og forhåndsvisninger ikke tæller med).

"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ViewCounter({ articleId }: { articleId: string }) {
  useEffect(() => {
    const key = `fs-view-${articleId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* privat vindue: tæl alligevel */
    }
    createClient().rpc("count_article_view", { p_article: articleId }).then(() => {});
  }, [articleId]);
  return null;
}
