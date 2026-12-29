import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { EJSON } from 'bson';

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
if (!mongoUri) {
  console.error('Thiếu MONGODB_URI trong backend/.env');
  process.exit(1);
}

const backupFile = path.resolve(process.cwd(), '../database_export/smartfood_full_backup.json');
if (!fs.existsSync(backupFile)) {
  console.error(`Không tìm thấy file backup: ${backupFile}`);
  process.exit(1);
}

try {
  const raw = JSON.parse(fs.readFileSync(backupFile, 'utf-8'));
  const collections = raw.collections || {};

  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;

  for (const [colName, docsSerialized] of Object.entries(collections)) {
    const docs = EJSON.deserialize(docsSerialized);
    if (!Array.isArray(docs) || docs.length === 0) {
      console.log(` - ${colName}: 0 bản ghi (bỏ qua)`);
      continue;
    }

    const col = db.collection(colName);
    await col.deleteMany({});
    await col.insertMany(docs);
    console.log(` - ${colName}: đã khôi phục ${docs.length} bản ghi`);
  }

  console.log('Hoàn tất khôi phục CSDL!');
} catch (err) {
  console.error('Lỗi khi khôi phục CSDL:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
