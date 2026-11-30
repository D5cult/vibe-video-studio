import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, WebMOutputFormat, getFirstEncodableVideoCodec } from './mediabunny.mjs';
import { drawFrame, fps, height, width } from './canvas.mjs';

const formats = [
  { name: 'MP4', extension: 'mp4', mime: 'video/mp4', codecs: ['avc'], create: () => new Mp4OutputFormat() },
  { name: 'WebM', extension: 'webm', mime: 'video/webm', codecs: ['vp9', 'vp8'], create: () => new WebMOutputFormat() },
];
const bitrate = 2_200_000;

export async function supportedFormats() {
  const supported = [];
  for (const format of formats) {
    const codec = await getFirstEncodableVideoCodec(format.codecs, { width, height, bitrate });
    if (codec) supported.push({ ...format, codec });
  }
  return supported;
}

export async function exportVideo(project, format, duration, onProgress) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  const target = new BufferTarget();
  const output = new Output({ format: format.create(), target });
  const source = new CanvasSource(canvas, { codec: format.codec, bitrate, latencyMode: 'quality' });
  output.addVideoTrack(source, { frameRate: fps });
  const frames = duration * fps;
  await output.start();
  try {
    for (let frame = 0; frame < frames; frame++) {
      drawFrame(ctx, project, frame / fps);
      await source.add(frame / fps, 1 / fps);
      if (frame % fps === 0) onProgress(frame / frames);
    }
    await output.finalize();
    onProgress(1);
    return new Blob([target.buffer], { type: format.mime });
  } catch (error) {
    await output.cancel();
    throw error;
  }
}
