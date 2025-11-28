import Tesseract from 'tesseract.js';
import pdf from 'pdf-parse';

function parseFieldsFromText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const full = lines.join(' ');

  // ownerName
  let ownerName;
  const nameRegexes = [
    /owner\s*name\s*[:#-]?\s*([A-Za-z][A-Za-z .'-]{2,})/i,
    /name\s*[:#-]?\s*([A-Za-z][A-Za-z .'-]{2,})/i
  ];
  for (const r of nameRegexes) {
    const m = full.match(r);
    if (m && m[1]) { ownerName = m[1].trim(); break; }
  }

  // surveyNumber
  let surveyNumber;
  const surveyRegex = /(survey\s*(?:no\.?|number)?|sy\.?\s*no\.?|plot\s*no\.?)\s*[:#-]?\s*([A-Za-z0-9\/-]{2,})/i;
  const sm = full.match(surveyRegex);
  if (sm && sm[2]) surveyNumber = sm[2].trim();

  // address
  let address;
  const addrLine = lines.find((l) => /^address\b/i.test(l));
  if (addrLine) {
    const a = addrLine.replace(/^address\s*[:#-]?\s*/i, '').trim();
    if (a) address = a;
  } else {
    // fallback: look for patterns like Village/Taluk/District
    const village = full.match(/village\s*[:#-]?\s*([A-Za-z .'-]{2,})/i)?.[1];
    const district = full.match(/district\s*[:#-]?\s*([A-Za-z .'-]{2,})/i)?.[1];
    if (village || district) address = [village, district].filter(Boolean).join(', ');
  }

  return { ownerName, surveyNumber, address };
}

export async function ocrImage(buffer) {
  const { data } = await Tesseract.recognize(buffer, 'eng');
  const rawText = (data?.text || '').trim();
  const confidence = typeof data?.confidence === 'number' ? data.confidence : undefined;
  const extractedFields = parseFieldsFromText(rawText);
  return { rawText, confidence, extractedFields };
}

export async function extractTextFromPdf(buffer) {
  const data = await pdf(buffer);
  const rawText = (data?.text || '').trim();
  // pdf-parse doesn't provide OCR confidence; use heuristic based on non-empty extraction
  const confidence = rawText ? 1 : 0;
  const extractedFields = parseFieldsFromText(rawText);
  return { rawText, confidence, extractedFields };
}

export { parseFieldsFromText };
