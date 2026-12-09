const coach = new Image();
coach.src = new URL('./coach.webp', import.meta.url).href;

// Each row contains four photographed-style poses in movement order.
const sequences = {
  push: {row: 0, duration: 4, frames: [0, 1, 2, 3, 2, 1]},
  heel: {row: 1, duration: 3, frames: [0, 1, 2, 3, 2, 1]},
  walk: {row: 2, duration: 1.1, frames: [0, 1, 2, 3, 2, 1]},
  roll: {row: 3, duration: 3, frames: [3, 0, 1, 2]}
};

export function draw(canvas, move, seconds) {
  const {row, duration, frames} = sequences[move];
  const cycle = Math.max(0, seconds) / duration;
  const column = frames[Math.floor(cycle * frames.length) % frames.length];
  const mirror = move === 'walk' && Math.floor(cycle) % 2 === 1;
  const context = canvas.getContext('2d');
  if (!coach.naturalWidth) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!coach.complete) coach.onload = () => draw(canvas, move, seconds);
    return;
  }
  const size = coach.naturalWidth / 4;
  context.save();
  if (mirror) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  // Trim the seams between adjacent poses.
  context.drawImage(coach, column * size + 2, row * size + 2, size - 4, size - 4,
    0, 0, canvas.width, canvas.height);
  context.restore();
}
