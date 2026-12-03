export default async function handler(req, res) {
  // Hanya izinkan metode POST agar kredensial tidak pernah lewat URL GET
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed. Gunakan POST."
    });
  }

  const gasUrl = process.env.GAS_WEBAPP_URL;
  const secretKey = process.env.GAS_SECRET_KEY;

  if (!gasUrl || !secretKey) {
    return res.status(500).json({
      success: false,
      message: "Konfigurasi server Vercel (GAS_WEBAPP_URL / GAS_SECRET_KEY) belum diatur."
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);

    const gasResponse = await fetch(gasUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...req.body,
        apiKey: secretKey
      }),
      redirect: "follow",
      signal: controller.signal
    });

    clearTimeout(timeout);

    const textData = await gasResponse.text();
    let jsonData;
    try {
      jsonData = JSON.parse(textData);
    } catch (parseErr) {
      return res.status(502).json({
        success: false,
        message: "Respons dari server database tidak valid."
      });
    }

    return res.status(200).json(jsonData);
  } catch (err) {
    const isTimeout = err.name === "AbortError";
    return res.status(504).json({
      success: false,
      message: isTimeout
        ? "Koneksi ke server database melebihi batas waktu."
        : "Gagal menghubungi server autentikasi."
    });
  }
}
