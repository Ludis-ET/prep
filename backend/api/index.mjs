import { handleApi } from "../server/api.mjs";

export default async function handler(req, res) {
  const handled = await handleApi(req, res);
  if (!handled) {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: true, service: "oa-prep-backend" }));
  }
}
