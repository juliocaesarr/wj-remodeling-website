// This is a browser-restricted Maps JavaScript API key, intentionally sent to the website browser (never a server-only key).
export async function GET(request) {
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };
  const hostname = new URL(request.url).hostname;
  if (!['wjremodelingtn.com','www.wjremodelingtn.com'].includes(hostname)) return new Response(JSON.stringify({error:'Not available on this domain'}), {status:403,headers});
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'same-site') return new Response(JSON.stringify({error:'Same-origin request required'}), {status:403,headers});
  const key = process.env.GOOGLE_MAPS_BROWSER_KEY;
  if (!key) { console.error('Missing Google Maps browser configuration'); return new Response(JSON.stringify({error:'Review configuration unavailable'}), {status:503,headers}); }
  return new Response(JSON.stringify({key}), {headers});
}
