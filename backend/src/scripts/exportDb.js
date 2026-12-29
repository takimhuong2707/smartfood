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

const outDir = path.resolve(process.cwd(), '../database_export');
fs.mkdirSync(outDir, { recursive: true });

try {
  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;
  const dbName = db.databaseName;

  const collections = await db.listCollections().toArray();
  collections.sort((a, b) => a.name.localeCompare(b.name));

  const summary = [];
  const fullBackup = {
    database: dbName,
    exportedAt: new Date().toISOString(),
    collections: {},
  };

  for (const col of collections) {
    const docs = await db.collection(col.name).find({}).toArray();
    const serialized = EJSON.serialize(docs, { relaxed: true });

    const filePath = path.join(outDir, `${col.name}.json`);
    fs.writeFileSync(filePath, JSON.stringify(serialized, null, 2), 'utf-8');

    fullBackup.collections[col.name] = serialized;
    summary.push({ collection: col.name, count: docs.length, file: `${col.name}.json` });
  }

  const backupPath = path.join(outDir, 'smartfood_full_backup.json');
  fs.writeFileSync(backupPath, JSON.stringify(fullBackup, null, 2), 'utf-8');

  console.log(`Đã xuất CSDL "${dbName}" vào thư mục: ${outDir}`);
  for (const row of summary) {
    console.log(` - ${row.collection}: ${row.count} bản ghi -> ${row.file}`);
  }
  console.log(` - File gộp toàn bộ: smartfood_full_backup.json`);
} catch (err) {
  console.error('Lỗi khi xuất CSDL:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
