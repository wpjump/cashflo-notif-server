const admin = require('firebase-admin');

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  if (!admin.apps.length) {
    try {
      const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT;
      
      if (!rawJson) {
        throw new Error("FIREBASE_SERVICE_ACCOUNT is missing/empty");
      }

      const serviceAccount = JSON.parse(rawJson);
      
      console.log("✅ Attempting to init Firebase for Project ID:", serviceAccount.project_id);

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      
    } catch (error) {
      console.error("❌ Firebase Init Error:", error.message);
      return res.status(500).json({ 
        error: "Server Configuration Error", 
        details: error.message 
      });
    }
  }

  const { tokens, title, body, data } = req.body;

  if (!tokens || !tokens.length) return res.status(400).send('No tokens provided');

  try {
    const message = {
      tokens: tokens,
      notification: { title, body },
      data: data || {}
    };

    console.log(`📤 Sending notification to ${tokens.length} devices...`);
    
    const response = await admin.messaging().sendMulticast(message);
    
    console.log("✅ Send Result:", JSON.stringify(response));
    res.status(200).json({ success: true, results: response });
    
  } catch (error) {
    console.error("❌ Send Error:", error);
    res.status(500).json({ error: error.message, code: error.code });
  }
}
