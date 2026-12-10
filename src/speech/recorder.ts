const PREFERRED = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];

export function pickMimeType(isSupported: (t: string) => boolean): string | undefined {
  return PREFERRED.find((t) => isSupported(t));
}

export interface Recorder {
  start(): Promise<void>;
  stop(): Promise<Blob>;
}

export function createRecorder(): Recorder {
  let stream: MediaStream | undefined;
  let rec: MediaRecorder | undefined;
  const chunks: Blob[] = [];
  return {
    async start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        const name = (e as { name?: string }).name;
        throw new Error(name === 'NotAllowedError' || name === 'SecurityError' ? 'mic-denied' : 'mic-unavailable');
      }
      const mimeType = pickMimeType((t) => MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunks.length = 0;
      rec.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data); };
      rec.start();
    },
    stop() {
      return new Promise((resolve) => {
        if (!rec) return resolve(new Blob());
        rec.onstop = () => {
          stream?.getTracks().forEach((t) => t.stop());
          resolve(new Blob(chunks, { type: rec?.mimeType || 'audio/mp4' }));
        };
        rec.stop();
      });
    },
  };
}
