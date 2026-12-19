import type { UploadedDoc } from '../types/quiz';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.csv'];

export function readFileAsUploadedDoc(file: File): Promise<UploadedDoc> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('File exceeds the 10 MB limit. Please choose a smaller document.'));
      return;
    }

    const lower = file.name.toLowerCase();
    const isSupported = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isSupported) {
      reject(new Error('Unsupported file type. Please upload a PDF, DOCX, TXT, MD, or CSV file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error('Could not read the selected file. Please try again.'));
    };
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      if (!base64) {
        reject(new Error('The selected file appears to be empty.'));
        return;
      }
      resolve({
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        base64,
      });
    };
    reader.readAsDataURL(file);
  });
}
