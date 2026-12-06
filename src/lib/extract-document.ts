const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_CHARS = 20000;

const DOCX_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class DocumentExtractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentExtractError";
  }
}

function normalizeExtractedText(value: string) {
  return value.replace(/\u0000/g, " ").replace(/\s+\n/g, "\n").trim();
}

export async function extractOfferDocument(file: File) {
  if (file.size > MAX_FILE_BYTES) {
    throw new DocumentExtractError(
      "Please upload a file smaller than 5 MB."
    );
  }

  const name = file.name || "offer-letter";
  const type = file.type;
  const lowerName = name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  let text = "";

  if (type === "text/plain" || lowerName.endsWith(".txt")) {
    text = buffer.toString("utf8");
  } else if (type === "application/pdf" || lowerName.endsWith(".pdf")) {
    const { extractText } = await import("unpdf");
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    text = result.text;
  } else if (type === DOCX_TYPE || lowerName.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else {
    throw new DocumentExtractError(
      "Upload a PDF, Word (.docx), or text file, or paste the offer message instead."
    );
  }

  text = normalizeExtractedText(text).slice(0, MAX_TEXT_CHARS);

  if (text.length < 20) {
    throw new DocumentExtractError(
      "Could not read enough text from that file. Try a text-based PDF, a .docx file, or paste the message."
    );
  }

  return { text, fileName: name };
}
