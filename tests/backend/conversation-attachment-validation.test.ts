import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_ATTACHMENT_MIME_TYPES,
  matchesDeclaredMimeType,
} from '../../backend/src/modules/conversaciones/attachmentValidation.js';

test('accepts valid magic bytes for all supported binary MIME types', () => {
  assert.equal(matchesDeclaredMimeType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), 'image/jpeg'), true);
  assert.equal(
    matchesDeclaredMimeType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]), 'image/png'),
    true,
  );
  assert.equal(matchesDeclaredMimeType(Buffer.from('GIF87a...'), 'image/gif'), true);
  assert.equal(matchesDeclaredMimeType(Buffer.from('GIF89a...'), 'image/gif'), true);

  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0x00, 0x00, 0x00]), Buffer.from('WEBP')]);
  assert.equal(matchesDeclaredMimeType(webp, 'image/webp'), true);

  assert.equal(matchesDeclaredMimeType(Buffer.from('ID3\x03\x00\x00'), 'audio/mpeg'), true);
  assert.equal(matchesDeclaredMimeType(Buffer.from([0xff, 0xfb, 0x90, 0x64]), 'audio/mp3'), true);

  const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0x00, 0x00, 0x00]), Buffer.from('WAVE')]);
  assert.equal(matchesDeclaredMimeType(wav, 'audio/wav'), true);
  assert.equal(matchesDeclaredMimeType(wav, 'audio/x-wav'), true);
  assert.equal(matchesDeclaredMimeType(wav, 'audio/wave'), true);

  assert.equal(matchesDeclaredMimeType(Buffer.from('OggS\x00\x02'), 'audio/ogg'), true);

  const mp4 = Buffer.concat([Buffer.from([0x00, 0x00, 0x00, 0x18]), Buffer.from('ftypisom')]);
  assert.equal(matchesDeclaredMimeType(mp4, 'video/mp4'), true);

  assert.equal(matchesDeclaredMimeType(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f]), 'video/webm'), true);
  assert.equal(matchesDeclaredMimeType(Buffer.from('%PDF-1.7\n'), 'application/pdf'), true);
});

test('accepts printable UTF-8 with tab and newlines for text/plain', () => {
  const validText = Buffer.from('Hola Ashakids!\tPrimera línea\nSegunda línea\r\nÁéíóú ñ', 'utf8');
  assert.equal(matchesDeclaredMimeType(validText, 'text/plain'), true);
});

test('rejects invalid UTF-8 or control characters for text/plain', () => {
  assert.equal(matchesDeclaredMimeType(Buffer.from([0xff, 0xfe, 0x00]), 'text/plain'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.from('texto\x00oculto', 'utf8'), 'text/plain'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.from('texto\x07alerta', 'utf8'), 'text/plain'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.from('texto\x7fdel', 'utf8'), 'text/plain'), false);
});

test('rejects mismatched declared MIME types and empty or unknown inputs', () => {
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(matchesDeclaredMimeType(pngBytes, 'image/jpeg'), false);
  assert.equal(matchesDeclaredMimeType(pngBytes, 'application/pdf'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.from('<html><script>alert(1)</script></html>'), 'application/pdf'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.from('MZ\x90\x00\x03\x00'), 'image/png'), false);
  assert.equal(matchesDeclaredMimeType(Buffer.alloc(0), 'text/plain'), false);
  assert.equal(matchesDeclaredMimeType(pngBytes, 'application/octet-stream'), false);
  assert.equal(SUPPORTED_ATTACHMENT_MIME_TYPES.has('application/octet-stream'), false);
});
