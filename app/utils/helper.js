import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function uploadFile(file) {
    try {
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadDir, { recursive: true });
  const extension = file.name.split('.').pop();
  const filename = `${uuidv4()}.${extension}`;
  const filepath = path.join(uploadDir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filepath, buffer);

  return `/uploads/${filename}`;
    } catch (error) {
        console.log(error)
        return "";
    }
}


// Central API helper utilities

export const jsonResponse = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export const parseBoolean = (val) => {
  if (val === null || val === undefined) return false;
  return String(val).toLowerCase() === "true";
};
