const { createClient } = require("redis");

const redis = createClient({ url: process.env.REDIS_URL });

redis.on("error", (err) => {
  console.error("Redis error:", err);
});

let redisReady = null;

async function ensureRedis() {
  if (!redisReady) redisReady = redis.connect();
  return redisReady;
}

async function readJson(response) {
  const text = await response.text();
  try {
    return { text, json: JSON.parse(text) };
  } catch {
    return { text, json: null };
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    await ensureRedis();

    const { activationKey, email, newPassword } = req.body || {};
    if (!activationKey || !email || !newPassword) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const recordRaw = await redis.get(`avatar-activation:${activationKey}`);
    if (!recordRaw) {
      return res.status(404).json({ error: "Activation record not found or expired" });
    }

    const record = JSON.parse(recordRaw);
    if (String(record.email).toLowerCase() !== String(email).toLowerCase()) {
      return res.status(403).json({ error: "Activation token does not match the email address" });
    }

    const apiUrl = record.testMode ? process.env.OASIS_API_URL_TEST : process.env.OASIS_API_URL_LIVE;
    if (!apiUrl) {
      return res.status(500).json({ error: "Missing OASIS API URL" });
    }

    if (record.verificationToken) {
      const verifyRes = await fetch(`${apiUrl}/api/Avatar/verify-email?token=${encodeURIComponent(record.verificationToken)}`, {
        method: "GET",
        headers: { Accept: "application/json" }
      });

      if (!verifyRes.ok) {
        const verifyBody = await readJson(verifyRes);
        const msg = verifyBody.json?.message || verifyBody.json?.error || verifyBody.text || `HTTP ${verifyRes.status}`;
        throw new Error(`Avatar verification failed (${verifyRes.status}): ${msg}`);
      }
    }

    const authRes = await fetch(`${apiUrl}/api/Avatar/authenticate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        username: record.username || email,
        password: record.tempPassword
      })
    });

    const authBody = await readJson(authRes);
    if (!authRes.ok) {
      const msg = authBody.json?.message || authBody.json?.error || authBody.text || `HTTP ${authRes.status}`;
      throw new Error(`Temporary avatar login failed (${authRes.status}): ${msg}`);
    }

    const token = authBody.json?.result?.result?.jwtToken
      || authBody.json?.result?.jwtToken
      || authBody.json?.jwtToken
      || authBody.json?.token;

    if (!token) {
      throw new Error("No JWT token returned from temporary avatar login");
    }

    const updateRes = await fetch(`${apiUrl}/api/Avatar/update-by-email/${encodeURIComponent(email)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        email,
        username: record.username || email,
        password: newPassword,
        currentPassword: record.tempPassword,
        confirmPassword: newPassword
      })
    });

    const updateBody = await readJson(updateRes);
    if (!updateRes.ok || updateBody.json?.isError || updateBody.json?.result?.isError) {
      const msg = updateBody.json?.result?.message || updateBody.json?.message || updateBody.json?.error || updateBody.text || `HTTP ${updateRes.status}`;
      throw new Error(`Password update failed (${updateRes.status}): ${msg}`);
    }

    await redis.del(`avatar-activation:${activationKey}`);

    return res.status(200).json({
      success: true,
      avatarId: record.avatarId,
      email
    });
  } catch (error) {
    console.error("activate-avatar error:", error);
    return res.status(500).json({ error: error.message || "Activation failed" });
  }
}
