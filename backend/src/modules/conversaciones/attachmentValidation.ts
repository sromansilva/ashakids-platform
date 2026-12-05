const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

export const SUPPORTED_ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'text/plain',
]);

function hasPrefix(buffer: Buffer, bytes: number[], offset = 0): boolean {
  if (buffer.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buffer[offset + i] !== bytes[i]) return false;
  }
  return true;
}

function hasAscii(buffer: Buffer, text: string, offset = 0): boolean {
  if (buffer.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (buffer[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

function isJpeg(buffer: Buffer): boolean {
  return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
}

function isPng(buffer: Buffer): boolean {
  return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function isGif(buffer: Buffer): boolean {
  return hasAscii(buffer, 'GIF87a') || hasAscii(buffer, 'GIF89a');
}

function isWebp(buffer: Buffer): boolean {
  return buffer.length >= 12 && hasAscii(buffer, 'RIFF', 0) && hasAscii(buffer, 'WEBP', 8);
}

function isMp3OrMpeg(buffer: Buffer): boolean {
  if (hasAscii(buffer, 'ID3')) return true;
  return buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0 && (buffer[1] & 0x06) !== 0x00;
}

function isWav(buffer: Buffer): boolean {
  return buffer.length >= 12 && hasAscii(buffer, 'RIFF', 0) && hasAscii(buffer, 'WAVE', 8);
}

function isOgg(buffer: Buffer): boolean {
  return hasAscii(buffer, 'OggS');
}

function isMp4(buffer: Buffer): boolean {
  return buffer.length >= 12 && hasAscii(buffer, 'ftyp', 4);
}

function isWebm(buffer: Buffer): boolean {
  return hasPrefix(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
}

function isPdf(buffer: Buffer): boolean {
  return hasAscii(buffer, '%PDF-');
}

function isPrintableUtf8Text(buffer: Buffer): boolean {
  if (buffer.length === 0) return false;
  let decoded: string;
  try {
    decoded = utf8Decoder.decode(buffer);
  } catch {
    return false;
  }
  for (let i = 0; i < decoded.length; i += 1) {
    const code = decoded.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d) continue;
    if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
      return false;
    }
  }
  return true;
}

/**
 * Validates that the raw file bytes match the declared MIME type.
 */
export function matchesDeclaredMimeType(buffer: Buffer, mimeType: string): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  const normalized = String(mimeType || '').toLowerCase();
  switch (normalized) {
    case 'image/jpeg':
      return isJpeg(buffer);
    case 'image/png':
      return isPng(buffer);
    case 'image/gif':
      return isGif(buffer);
    case 'image/webp':
      return isWebp(buffer);
    case 'audio/mpeg':
    case 'audio/mp3':
      return isMp3OrMpeg(buffer);
    case 'audio/wav':
    case 'audio/x-wav':
    case 'audio/wave':
      return isWav(buffer);
    case 'audio/ogg':
      return isOgg(buffer);
    case 'video/mp4':
      return isMp4(buffer);
    case 'video/webm':
      return isWebm(buffer);
    case 'application/pdf':
      return isPdf(buffer);
    case 'text/plain':
      return isPrintableUtf8Text(buffer);
    default:
      return false;
  }
}
