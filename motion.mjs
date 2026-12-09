// Side view. Hands and toes stay fixed at the wall and floor during a push-up.
export function draw(canvas, move, seconds) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 320, 210);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function line(color, width, ...points) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const point of points) ctx.lineTo(...point);
    ctx.stroke();
  }
  function dot(point, radius, color) {
    ctx.beginPath();
    ctx.arc(...point, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  const blue = '#269fff', light = '#d6edff', dark = '#477096';
  const cycle = seconds * Math.PI * 2 / (move === 'walk' ? 1.6 : 4);
  const fraction = (1 - Math.cos(cycle)) / 2;
  const push = move === 'push', heel = move === 'heel';
  const lift = heel ? 9 * fraction : 0;
  const angle = push ? .26 + .22 * fraction : 0;
  const base = [push ? 116 : 148 + lift * .3, 184 - lift];
  const body = length => [base[0] + length * Math.sin(angle), base[1] - length * Math.cos(angle)];
  const hip = body(78), shoulder = body(134);
  line('#47586c', 2, [42,190], [278,190]);
  if (push || heel) line('#6c93b8', 4, [216,18], [216,189]);
  for (const side of [-1, 1]) {
    const stride = move === 'walk' ? Math.sin(cycle) * side : 0;
    const knee = Math.max(0, stride);
    const ankle = [base[0] - 7 * knee, base[1] - 17 * knee * knee];
    const color = side === 1 ? blue : dark;
    line(color, 13, hip, [body(39)[0] + 24 * knee, body(39)[1] + 8 * knee], ankle);
    line(color, 9, ankle, [ankle[0] + 17 - lift * .3, 185 - 17 * knee * knee]);
  }
  line(blue, 25, hip, shoulder);
  dot(body(156), 14, light);
  dot([body(156)[0]+10,body(156)[1]-1], 2, '#0b111b');
  if (push || heel) {
    const hand = [213,55];
    const dx = hand[0]-shoulder[0], dy = hand[1]-shoulder[1];
    const distance = Math.hypot(dx,dy);
    const bend = Math.sqrt(Math.max(0, 32 ** 2 - distance ** 2 / 4));
    const elbow = [shoulder[0]+dx/2-dy*bend/distance, shoulder[1]+dy/2+dx*bend/distance];
    line(light, 9, shoulder, elbow, hand);
  } else {
    const arm = move === 'roll' ? [148+7*Math.cos(cycle),50-7*Math.sin(cycle)] : shoulder;
    const swing = move === 'walk' ? -Math.sin(cycle) * .5 : 0;
    line(light, 10, arm, [arm[0]+30*Math.sin(swing),arm[1]+30*Math.cos(swing)],
      [arm[0]+55*Math.sin(swing)+6,arm[1]+55*Math.cos(swing)+4]);
    dot(arm, 7, light);
  }
}
