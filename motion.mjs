const clips = new Map();
let current;
export async function playLoop(video, move) {
  current = move;
  try {
    if (!clips.has(move)) {
      // A local blob lets Safari seek even when the offline cache holds a full response.
      clips.set(move, fetch('./' + move + '.mp4').then(async response => {
        if (!response.ok) throw Error('Video nicht verfügbar');
        return URL.createObjectURL(await response.blob());
      }));
    }
    const url = await clips.get(move);
    if (current !== move || video.hidden) return;
    if (video.src !== url) video.src = url;
    video.muted = true;
    await video.play();
  } catch {
    clips.delete(move);
    if (current === move) video.controls = true;
  }
}
export function stopLoop(video) {
  current = null;
  video.pause();
}
