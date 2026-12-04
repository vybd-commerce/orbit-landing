/* /api/site/rainmaker, /api/site/waitlist, /api/site/book and /api/site/admin (/analytics) in one function.
   Vercel's Hobby plan deploys at most 12 functions, so these share one; each handler lives in its
   own _*.ts file, which Vercel does not deploy on its own. track and digest stay separate files. */
import * as admin from "./_admin.js";
import * as book from "./_book.js";
import * as rainmaker from "./_rainmaker.js";
import * as waitlist from "./_waitlist.js";

type Handler = (request: Request) => Promise<Response>;
const ROUTES: Record<string, { GET?: Handler; POST?: Handler }> = { admin, analytics: admin, book, rainmaker, waitlist };

/* The last path segment names the handler: /api/site/book, or /analytics when Vercel passes the rewritten URL. */
function pick(request: Request, method: "GET" | "POST") {
    const name = new URL(request.url).pathname.replace(/\/+$/, "").split("/").pop() ?? "";
    return Object.hasOwn(ROUTES, name) ? ROUTES[name][method] : undefined;
}

const notFound = () => new Response("Not found", { status: 404 });
export const GET = (request: Request) => (pick(request, "GET") ?? notFound)(request);
export const POST = (request: Request) => (pick(request, "POST") ?? notFound)(request);
