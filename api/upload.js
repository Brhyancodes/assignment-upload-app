const formidable = require('formidable');
const FormData = require('form-data');
const fetch = require('node-fetch');
const fs = require('fs');

// Disable default body parser
module.exports.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse form data
    const form = formidable({
      maxFileSize: 10 * 1024 * 1024, // 10MB
      keepExtensions: true,
    });

    const [fields, files] = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        else resolve([fields, files]);
      });
    });

    // Extract fields
    const studentName = Array.isArray(fields.studentName) ? fields.studentName[0] : fields.studentName;
    const assignmentId = Array.isArray(fields.assignmentId) ? fields.assignmentId[0] : fields.assignmentId;
    const admissionNumber = Array.isArray(fields.admissionNumber) ? fields.admissionNumber[0] : fields.admissionNumber;
    
    // Get image file
    const imageFile = Array.isArray(files.image) ? files.image[0] : files.image;

    if (!imageFile) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Validate environment variables
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      return res.status(500).json({ 
        error: 'Server configuration error: Missing Cloudinary credentials' 
      });
    }

    // Upload to Cloudinary
    const formData = new FormData();
    formData.append('file', fs.createReadStream(imageFile.filepath));
    formData.append('upload_preset', uploadPreset);
    formData.append('context', `student_name=${studentName}|assignment_id=${assignmentId}|admission_number=${admissionNumber}`);
    formData.append('folder', 'assignments');

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    const uploadResponse = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: formData,
    });

    const uploadResult = await uploadResponse.json();

    if (!uploadResponse.ok) {
      throw new Error(uploadResult.error?.message || 'Cloudinary upload failed');
    }

    // Clean up temp file
    try {
      fs.unlinkSync(imageFile.filepath);
    } catch (e) {
      // Ignore cleanup errors
    }

    // Return success response
    return res.status(200).json({
      success: true,
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      metadata: {
        studentName,
        assignmentId,
        admissionNumber,
      },
    });

  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ 
      error: error.message || 'Internal server error' 
    });
  }
};