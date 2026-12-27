# Separate API instead of Next.js

The website is a React app built with Vite, and the API is its own Hono app. Most of the product is an interactive app that people use after opening the demo or logging in, so building every page on a server would add little. Keeping the API separate also means a phone app could use it later without changes to the website.

## Considered options

- **Next.js:** the usual choice for React sites, with the website and server code in one framework. It is strongest when many public pages need to load fast and rank in search results. Here, only the first page does.
- **React and Vite with a separate API (chosen):** the website and the API have a clear boundary and can change independently.

## Consequences

- Without a page server, a plain React app stays blank until its scripts load. React Router builds the first page ahead of time to avoid that, as set in [react-router.config.ts](../../apps/web/react-router.config.ts).
- The website and the API should share one address, because login cookies are harder to set up across two. The development server already forwards `/api` to the API, and hosting should do the same.
- If many more public pages need to rank in search results, this decision is worth another look.
