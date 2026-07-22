/**
 * 공유 맛집 데이터 API (Cloudflare Pages Functions)
 *
 * 이 파일은 /api/entries 경로로 자동 매핑됩니다 (Cloudflare Pages의 규칙).
 * 로컬 python http.server로는 실행되지 않고, Cloudflare에 배포된 후에만 동작합니다.
 * (또는 로컬에서 `npx wrangler pages dev .`로 테스트 가능)
 *
 * 데이터는 Cloudflare KV라는 서버리스 저장소의 "entries"라는 키 하나에
 * JSON 배열 통째로 저장합니다. 개인/소규모 공유 용도라 이 정도면 충분합니다.
 *
 * env.ENTRIES_KV는 Cloudflare 대시보드에서 KV 네임스페이스를 만들고
 * Pages 프로젝트에 바인딩해야 사용 가능합니다 (README 참고).
 */

async function readEntries(env) {
  const raw = await env.ENTRIES_KV.get("entries");
  return raw ? JSON.parse(raw) : [];
}

async function writeEntries(env, entries) {
  await env.ENTRIES_KV.put("entries", JSON.stringify(entries));
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

// GET /api/entries — 전체 목록 조회
export async function onRequestGet({ env }) {
  const entries = await readEntries(env);
  return jsonResponse(entries);
}

// POST /api/entries — 새 항목 추가
export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "잘못된 요청 형식입니다." }, 400);
  }

  if (!body.name || !body.category || typeof body.lat !== "number" || typeof body.lng !== "number") {
    return jsonResponse({ error: "name, category, lat, lng는 필수입니다." }, 400);
  }

  const entries = await readEntries(env);

  const entry = {
    id: Date.now(),
    name: String(body.name).slice(0, 100),
    category: String(body.category).slice(0, 30),
    address: String(body.address || "").slice(0, 200),
    lat: body.lat,
    lng: body.lng,
    visitDate: String(body.visitDate || new Date().toISOString().slice(0, 10)),
    rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
    review: String(body.review || "").slice(0, 1000),
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 10).map(t => String(t).slice(0, 30)) : [],
  };

  entries.push(entry);
  await writeEntries(env, entries);

  return jsonResponse(entry, 201);
}

// DELETE /api/entries?id=1234 — 항목 삭제
export async function onRequestDelete({ request, env }) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return jsonResponse({ error: "id 쿼리 파라미터가 필요합니다." }, 400);

  const entries = await readEntries(env);
  const remaining = entries.filter(e => e.id !== id);
  await writeEntries(env, remaining);

  return jsonResponse({ ok: true, deleted: id });
}
