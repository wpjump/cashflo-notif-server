const admin = require('firebase-admin');

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  if (!admin.apps.length) {
    try {
      const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT;
      if (!rawJson) throw new Error("FIREBASE_SERVICE_ACCOUNT missing");
      
      const serviceAccount = JSON.parse(rawJson);
      
      console.log("✅ Init Firebase Project:", serviceAccount.project_id);

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    } catch (error) {
      console.error("❌ Init Error:", error.message);
      return res.status(500).json({ error: "Server Config Error", details: error.message });
    }
  }

  const { tokens, title, body, data } = req.body;

  if (!tokens || !tokens.length) return res.status(400).send('No tokens provided');

  try {
    const message = {
      tokens: tokens, // Array token
      notification: { title, body },
      data: data || {}
    };

    console.log(`📤 Sending to ${tokens.length} devices via HTTP v1...`);
    
    const response = await admin.messaging().sendEachForMulticast(message);
    
    console.log("✅ Success count:", response.successCount);
    
    if (response.failureCount > 0) {
        console.log("⚠️ Failed count:", response.failureCount);
        response.responses.forEach((resp, idx) => {
            if (!resp.success) {
                console.log(`❌ Token ke-${idx} gagal:`, resp.error);
            }
        });
    }

    res.status(200).json({ success: true, results: response });
    
  } catch (error) {
    console.error("❌ Fatal Send Error:", error);
    res.status(500).json({ error: error.message, code: error.code });
  }
}
