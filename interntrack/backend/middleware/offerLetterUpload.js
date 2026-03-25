const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const offerLetterDir = path.join(__dirname, '../uploads/offer-letters');
if (!fs.existsSync(offerLetterDir)) {
  fs.mkdirSync(offerLetterDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, offerLetterDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, `${uuidv4()}${ext}`);
  },
});

const offerLetterUpload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are accepted for offer letters.'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = offerLetterUpload;
