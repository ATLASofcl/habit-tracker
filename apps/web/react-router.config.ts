import type { Config } from "@react-router/dev/config";

export default {
  // No page server: the API is a separate app. The first page is built ahead of
  // time so visitors see it before the scripts load.
  ssr: false,
  prerender: ["/"],
} satisfies Config;
