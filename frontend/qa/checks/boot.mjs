// boot: the expected status, no uncaught page error, no failed /_next/ request. qa/run.mjs fills `ctx.events`.
export const scope = "page";
export function run({ events, route, status }) {
  const want = route.status ?? 200;
  return [...(status === want ? [] : [`answered ${status}, expected ${want}`]), ...events];
}
