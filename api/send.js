const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { tokens, title, body, data } = req.body;

  if (!tokens || !tokens.length) return res.status(400).send('No tokens');

  try {
    const message = {
      tokens: tokens,
      notification: { title, body },
      data: data || {}
    };

    const response = await admin.messaging().sendMulticast(message);
    res.status(200).json({ success: true, results: response });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
}
