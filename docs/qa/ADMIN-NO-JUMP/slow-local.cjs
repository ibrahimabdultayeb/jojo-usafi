// Optional QA preloader for next start. Delay reads on the local fixture only.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/^http:\/\/(localhost|127\.0\.0\.1):54321\/?$/.test(url)) throw Error("Local Supabase required");
const fetchLocal = globalThis.fetch;
const delays = {
  jojo_dashboard_summary: 600,
  jojo_dashboard_timeseries: 300,
  jojo_progress_weeks: 900,
  jojo_progress_days: 800,
  jojo_analytics_overview: 1300,
};
globalThis.fetch = async function (input, options) {
  const target = new URL(input.url ?? input);
  const name = target.pathname.split("/").at(-1);
  if (target.origin === new URL(url).origin && target.pathname.startsWith("/rest/v1/rpc/") && Object.hasOwn(delays, name)) {
    console.log("Delayed local read", name);
    await new Promise(resolve => setTimeout(resolve, delays[name]));
  }
  return fetchLocal(input, options);
};
