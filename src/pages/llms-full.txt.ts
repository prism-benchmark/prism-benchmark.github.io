import type { APIRoute } from "astro";
import markdown from "../../public/index.md?raw";

// Agents often probe /llms-full.txt for the whole text; serve the Markdown paper page there too.
export const GET: APIRoute = () => new Response(markdown);
