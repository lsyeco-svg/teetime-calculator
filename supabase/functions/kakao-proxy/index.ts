// 카카오 REST 키를 숨기고 티업 계산기(github.io)에서만 카카오 API를 쓰게 하는 프록시
const ALLOWED_ORIGINS = ["https://lsyeco-svg.github.io"];
const ALLOWED_PREFIXES = [
  "https://dapi.kakao.com/v2/local/search/",
  "https://apis-navi.kakaomobility.com/v1/directions",
  "https://apis-navi.kakaomobility.com/v1/future/directions",
];

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  const ok = ALLOWED_ORIGINS.includes(origin);
  const cors: Record<string, string> = {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: cors });
  const json = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
  if (!ok) return json({ msg: "허용되지 않은 사이트입니다." }, 403);

  const target = new URL(req.url).searchParams.get("u") ?? "";
  if (!ALLOWED_PREFIXES.some((p) => target.startsWith(p))) return json({ msg: "허용되지 않은 요청입니다." }, 400);

  const key = Deno.env.get("KAKAO_REST_KEY");
  if (!key) return json({ msg: "서버에 카카오 키가 설정되지 않았습니다." }, 500);

  const r = await fetch(target, { headers: { Authorization: `KakaoAK ${key}` } });
  return new Response(await r.text(), { status: r.status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
});
