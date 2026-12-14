const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, "../pictures"));
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const allowedTypes = new Set(["image/jpeg", "image/png", "image/jpg", "image/webp", "image/jfif"]);

const fileFilter = (_req, file, cb) => {
  cb(null, allowedTypes.has(file.mimetype));
};

module.exports = multer({ storage, fileFilter });
