
const cloudinary = require('cloudinary').v2;
const admin = require('firebase-admin');

// 1. Konfigurasi Cloudinary (Gunakan Environment Variables di Vercel)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
  });
}

const db = admin.firestore();

export default async function handler(req, res) {

  try {
    const snapshot = await db.collection('deleted_images_queue')
      .where('status', '==', 'pending')
      .limit(50)
      .get();

    if (snapshot.empty) {
      return res.status(200).json({ message: 'No images to delete' });
    }

    const docsToDelete = [];
    const publicIds = [];

    snapshot.forEach(doc => {
      const data = doc.data();
      if (data.public_id) {
        publicIds.push(data.public_id);
        docsToDelete.push(doc.ref);
      }
    });

    if (publicIds.length === 0) {
        return res.status(200).json({ message: 'No valid public_ids found' });
    }

    const cloudinaryResult = await cloudinary.api.delete_resources(publicIds);

    console.log('Cloudinary Delete Result:', cloudinaryResult);

    const batch = db.batch();
    docsToDelete.forEach(docRef => {
      batch.delete(docRef);
    });
    await batch.commit();

    return res.status(200).json({
      success: true,
      deleted_count: publicIds.length,
      cloudinary_response: cloudinaryResult
    });

  } catch (error) {
    console.error('Cron Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
