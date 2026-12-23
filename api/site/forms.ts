/* /api/site/rainmaker, /api/site/waitlist, /api/site/book, /api/site/giveback, /api/site/mou, /api/site/ecosystem and /api/site/admin (/analytics) in one function.
   Vercel's Hobby plan deploys at most 12 functions, so these share one; each handler lives in its
   own _*.ts file, which Vercel does not deploy on its own. track and digest stay separate files.
   vercel.json rewrites each URL here with ?fn=<name>. (A [form].ts dynamic route is not reached:
   the site's catch-all rewrite to /index.html wins over it.) */
import * as admin from "./_admin.js";
import * as book from "./_book.js";
import * as ecosystem from "./_ecosystem.js";
import * as giveback from "./_giveback.js";
import * as mou from "./_mou.js";
import * as rainmaker from "./_rainmaker.js";
import * as waitlist from "./_waitlist.js";

type Handler = (request: Request) => Promise<Response>;
const ROUTES: Record<string, { GET?: Handler; POST?: Handler }> = { admin, analytics: admin, book, ecosystem, giveback, mou, rainmaker, waitlist };

/* ?fn= from the rewrite, else the last path segment (Vercel may pass the URL as the visitor sent it). */
function pick(request: Request, method: "GET" | "POST") {
    const url = new URL(request.url);
    const name = url.searchParams.get("fn") ?? url.pathname.replace(/\/+$/, "").split("/").pop() ?? "";
    return Object.hasOwn(ROUTES, name) ? ROUTES[name][method] : undefined;
}

const notFound = () => new Response("Not found", { status: 404 });
export const GET = (request: Request) => (pick(request, "GET") ?? notFound)(request);
export const POST = (request: Request) => (pick(request, "POST") ?? notFound)(request);
