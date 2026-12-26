/**
 * Big Bad Chicken 2.5D - True Perspective Extrusion Renderer
 * Renders tall 2.5D landmarks (barns, silos, houses, skyscrapers, stadiums, volcanoes, moon)
 * with grounded sun-cast shadows, camera-relative depth parallax, lit/shaded walls & lift-off suction.
 */

const INK = '#1e1b2e';

export function drawExtrudedStructure(ctx, item, camX, camY, zoom, time) {
  const s = item.size * item.scale;
  const h = (item.height || s) * item.scale;
  const lift = item.suctionHeight || 0;

  // Screen-clamped 2.5D perspective shift so height is bold without distorting at extreme zooms
  const screenDx = Math.max(-1.15, Math.min(1.15, ((item.x - camX) * zoom) / 680));
  const screenDy = Math.max(-1.15, Math.min(1.15, ((item.y - camY) * zoom) / 480));

  const offX = screenDx * h * 0.22;
  const offY = screenDy * h * 0.16 - h * 0.44;

  // Rattle / suction wobble
  let wobble = 0;
  if (item.rattleTimer > 0) {
    wobble = Math.sin(time * 48 + item.wobblePhase) * 0.12 * (item.rattleTimer / 0.35);
  } else if (item.isSucked) {
    wobble = Math.sin(time * 22 + item.wobblePhase) * 0.14;
  }

  ctx.save();
  ctx.translate(item.x, item.y);

  // Grounded sun-cast shadow (shrinks slightly as item lifts into suction vortex)
  const shadowScale = Math.max(0.35, 1 - lift / (s * 2.5 + 1));
  ctx.save();
  ctx.translate(h * 0.24, h * 0.24);
  ctx.scale(shadowScale, shadowScale);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.95, s * 0.72, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Apply airborne suction elevation & rattle wobble
  ctx.translate(0, -lift);
  if (wobble !== 0) ctx.rotate(wobble);
  if (item.isSucked) ctx.rotate(item.rotation * 0.35);

  const strokeW = Math.max(2, s * 0.032);

  switch (item.extrudeType) {
    case 'fence':
      _drawFence(ctx, s, offX, offY, strokeW);
      break;
    case 'hay':
      _drawHayBale(ctx, s, offX, offY, strokeW);
      break;
    case 'silo':
      _drawSilo(ctx, s, offX, offY, strokeW);
      break;
    case 'barn':
      _drawBarn(ctx, s, offX, offY, strokeW);
      break;
    case 'house':
      _drawHouse(ctx, s, offX, offY, strokeW);
      break;
    case 'watertower':
      _drawWaterTower(ctx, s, offX, offY, strokeW);
      break;
    case 'mart':
      _drawGroceryMart(ctx, s, offX, offY, strokeW);
      break;
    case 'office':
      _drawOfficeTower(ctx, s, offX, offY, strokeW);
      break;
    case 'stadium':
      _drawStadium(ctx, s, offX, offY, strokeW);
      break;
    case 'skyscraper':
      _drawSkyscraper(ctx, s, offX, offY, strokeW);
      break;
    case 'ship':
      _drawCruiseLiner(ctx, s, offX, offY, strokeW);
      break;
    case 'mountain':
      _drawMountain(ctx, s, offX, offY, strokeW);
      break;
    case 'volcano':
      _drawVolcano(ctx, s, offX, offY, strokeW, time);
      break;
    case 'rocket':
      _drawRocketPad(ctx, s, offX, offY, strokeW, time);
      break;
    case 'satellite':
      _drawSatellite(ctx, s, offX, offY, strokeW, time);
      break;
    case 'moon':
      _drawMoon(ctx, s, offX, offY, strokeW, time);
      break;
    default:
      _drawExtrudedBox(ctx, -s * 0.7, -s * 0.7, s * 1.4, s * 1.4, offX, offY, item.color, item.accentColor, '#64748b', strokeW);
      break;
  }

  ctx.restore();
}

function _drawExtrudedBox(ctx, x, y, w, h, offX, offY, roofColor, frontColor, sideColor, lw) {
  const rx = x + offX;
  const ry = y + offY;

  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';

  // Side wall (right or left depending on offX)
  if (offX < 0) {
    // Right face visible
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(rx + w, ry);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.stroke();
  } else {
    // Left face visible
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx, ry + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.stroke();
  }

  // Front or Back face
  if (offY < 0) {
    // Bottom face visible (normal 3/4 view!)
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(rx, ry + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = frontColor;
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx + w, ry);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fillStyle = frontColor;
    ctx.fill();
    ctx.stroke();
  }

  // Roof face
  ctx.beginPath();
  ctx.rect(rx, ry, w, h);
  ctx.fillStyle = roofColor;
  ctx.fill();
  ctx.stroke();

  return { rx, ry, w, h };
}

function _drawFence(ctx, s, offX, offY, lw) {
  _drawExtrudedBox(ctx, -s * 0.85, -s * 0.22, s * 1.7, s * 0.44, offX, offY, '#ffffff', '#e2e8f0', '#cbd5e1', lw);
  // 3 pointed picket posts along top
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  for (const px of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.rect(px * s + offX - s * 0.14, offY - s * 0.28, s * 0.28, s * 0.56);
    ctx.fill();
    ctx.stroke();
  }
}

function _drawHayBale(ctx, s, offX, offY, lw) {
  const { rx, ry, w, h } = _drawExtrudedBox(
    ctx, -s * 0.78, -s * 0.56, s * 1.56, s * 1.12,
    offX, offY, '#facc15', '#eab308', '#ca8a04', lw
  );
  // Twine straps
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = lw * 1.1;
  ctx.beginPath();
  ctx.moveTo(rx + w * 0.28, ry);
  ctx.lineTo(rx + w * 0.28, ry + h);
  ctx.moveTo(rx + w * 0.72, ry);
  ctx.lineTo(rx + w * 0.72, ry + h);
  ctx.stroke();
}

function _drawSilo(ctx, s, offX, offY, lw) {
  const r = s * 0.68;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;

  // Cylinder walls (tangent bridge from base circle to roof circle)
  const angle = Math.atan2(offY, offX) + Math.PI / 2;
  const tx = Math.cos(angle) * r;
  const ty = Math.sin(angle) * r;

  const g = ctx.createLinearGradient(-r, 0, r, 0);
  g.addColorStop(0, '#94a3b8');
  g.addColorStop(0.35, '#e2e8f0');
  g.addColorStop(1, '#64748b');

  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx + offX, ty + offY);
  ctx.lineTo(-tx + offX, -ty + offY);
  ctx.lineTo(-tx, -ty);
  ctx.arc(0, 0, r, angle + Math.PI, angle, false);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.stroke();

  // Horizontal metal bands
  ctx.strokeStyle = 'rgba(30, 27, 46, 0.35)';
  ctx.lineWidth = lw * 0.7;
  for (const frac of [0.33, 0.66]) {
    ctx.beginPath();
    ctx.arc(offX * frac, offY * frac, r * 0.98, 0, Math.PI);
    ctx.stroke();
  }

  // Glossy red/silver dome cap
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(offX, offY, r, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(offX - r * 0.22, offY - r * 0.22, r * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = '#fca5a5';
  ctx.fill();
}

function _drawBarn(ctx, s, offX, offY, lw) {
  const x = -s * 0.85;
  const y = -s * 0.65;
  const w = s * 1.7;
  const h = s * 1.3;
  const { rx, ry } = _drawExtrudedBox(ctx, x, y, w, h, offX, offY, '#b91c1c', '#dc2626', '#991b1b', lw);

  // Gambrel roof ridge
  const peakX = rx + w * 0.5;
  const peakY = ry + h * 0.5 - s * 0.25;
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(rx, ry + h * 0.5);
  ctx.lineTo(rx + w, ry + h * 0.5);
  ctx.stroke();

  // White X-braced barn doors on front wall (base bottom edge -> roof bottom edge)
  ctx.fillStyle = '#f8fafc';
  const doorLeft = -s * 0.35 + offX * 0.45;
  const doorTop = y + h + offY * 0.85;
  const doorBottom = y + h;
  if (offY < 0) {
    ctx.beginPath();
    ctx.rect(doorLeft, doorTop, s * 0.7, Math.max(4, doorBottom - doorTop));
    ctx.fill();
    ctx.stroke();
  }

  // Cupola roof cap
  ctx.beginPath();
  ctx.rect(peakX - s * 0.18, peakY - s * 0.14, s * 0.36, s * 0.28);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.stroke();
}

function _drawHouse(ctx, s, offX, offY, lw) {
  const x = -s * 0.82;
  const y = -s * 0.68;
  const w = s * 1.64;
  const h = s * 1.36;
  const { rx, ry } = _drawExtrudedBox(ctx, x, y, w, h, offX, offY, '#ea580c', '#fef3c7', '#e2e8f0', lw);

  // Shingled pitched roof halves
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(rx, ry, w, h * 0.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(rx, ry + h * 0.5);
  ctx.lineTo(rx + w, ry + h * 0.5);
  ctx.stroke();

  // Brick chimney
  ctx.beginPath();
  ctx.rect(rx + w * 0.68, ry + h * 0.15, s * 0.26, s * 0.26);
  ctx.fillStyle = '#991b1b';
  ctx.fill();
  ctx.stroke();
}

function _drawWaterTower(ctx, s, offX, offY, lw) {
  const r = s * 0.58;
  // Steel X-brace stilt legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 1.5;
  for (const [lx, ly] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.48], [0.55, 0.48]]) {
    ctx.beginPath();
    ctx.moveTo(lx * s, ly * s);
    ctx.lineTo(lx * s * 0.7 + offX, ly * s * 0.7 + offY);
    ctx.stroke();
  }
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = lw * 0.9;
  for (const [lx, ly] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.48], [0.55, 0.48]]) {
    ctx.beginPath();
    ctx.moveTo(lx * s, ly * s);
    ctx.lineTo(lx * s * 0.7 + offX, ly * s * 0.7 + offY);
    ctx.stroke();
  }

  // Elevated tank body
  const tx = offX * 0.78;
  const ty = offY * 0.78;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(tx, ty, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0284c7';
  ctx.fill();
  ctx.stroke();

  // Conical top tank cap
  ctx.beginPath();
  ctx.arc(offX, offY, r * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(offX, offY, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#e0f2fe';
  ctx.fill();
  ctx.stroke();
}

function _drawGroceryMart(ctx, s, offX, offY, lw) {
  const x = -s * 0.92;
  const y = -s * 0.65;
  const w = s * 1.84;
  const h = s * 1.3;
  const { rx, ry } = _drawExtrudedBox(ctx, x, y, w, h, offX, offY, '#e2e8f0', '#10b981', '#059669', lw);

  // Striped storefront awning along front
  ctx.fillStyle = '#f97316';
  ctx.fillRect(rx, ry + h - s * 0.22, w, s * 0.22);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i += 2) {
    ctx.fillRect(rx + (i / 6) * w, ry + h - s * 0.22, w / 6, s * 0.22);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.strokeRect(rx, ry + h - s * 0.22, w, s * 0.22);

  // Rooftop HVAC & sign box
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(rx + w * 0.16, ry + h * 0.18, s * 0.42, s * 0.3);
  ctx.strokeRect(rx + w * 0.16, ry + h * 0.18, s * 0.42, s * 0.3);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(rx + w * 0.56, ry + h * 0.22, s * 0.52, s * 0.26);
  ctx.strokeRect(rx + w * 0.56, ry + h * 0.22, s * 0.52, s * 0.26);
}

function _drawOfficeTower(ctx, s, offX, offY, lw) {
  const x = -s * 0.74;
  const y = -s * 0.74;
  const w = s * 1.48;
  const h = s * 1.48;
  const { rx, ry } = _drawExtrudedBox(ctx, x, y, w, h, offX, offY, '#7dd3fc', '#0284c7', '#0369a1', lw);

  // Window mullions on front face
  if (offY < -8) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = lw * 0.65;
    for (const f of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(x + offX * f, y + h + offY * f);
      ctx.lineTo(x + w + offX * f, y + h + offY * f);
      ctx.stroke();
    }
  }

  // Rooftop mechanical penthouse
  ctx.beginPath();
  ctx.rect(rx + w * 0.24, ry + h * 0.24, w * 0.52, h * 0.52);
  ctx.fillStyle = '#bae6fd';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function _drawStadium(ctx, s, offX, offY, lw) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;

  // Outer bowl skirt
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.96, s * 0.74, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#64748b';
  ctx.fill();
  ctx.stroke();

  // Upper concrete seating rim
  ctx.beginPath();
  ctx.ellipse(offX * 0.65, offY * 0.65, s * 0.94, s * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();

  // Emerald playing field
  ctx.beginPath();
  ctx.ellipse(offX * 0.5, offY * 0.5, s * 0.62, s * 0.44, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#22c55e';
  ctx.fill();
  ctx.stroke();

  // Yard lines
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = lw * 0.6;
  for (const fx of [-0.3, 0, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(offX * 0.5 + fx * s, offY * 0.5 - s * 0.34);
    ctx.lineTo(offX * 0.5 + fx * s, offY * 0.5 + s * 0.34);
    ctx.stroke();
  }

  // 4 Floodlight towers
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 0.8;
  for (const [lx, ly] of [[-0.72, -0.45], [0.72, -0.45], [-0.72, 0.45], [0.72, 0.45]]) {
    ctx.beginPath();
    ctx.arc(lx * s + offX * 0.95, ly * s + offY * 0.95, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function _drawSkyscraper(ctx, s, offX, offY, lw) {
  const x = -s * 0.72;
  const y = -s * 0.72;
  const w = s * 1.44;
  const h = s * 1.44;

  // Lower tier
  _drawExtrudedBox(ctx, x, y, w, h, offX * 0.65, offY * 0.65, '#818cf8', '#4f46e5', '#3730a3', lw);

  // Upper setback crown
  const cw = w * 0.64;
  const ch = h * 0.64;
  const { rx, ry } = _drawExtrudedBox(
    ctx,
    -cw / 2 + offX * 0.65,
    -ch / 2 + offY * 0.65,
    cw,
    ch,
    offX * 0.35,
    offY * 0.35,
    '#c7d2fe',
    '#6366f1',
    '#4338ca',
    lw
  );

  // Rooftop Helipad circle & antenna spire
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = lw * 0.9;
  ctx.beginPath();
  ctx.arc(rx + cw * 0.5, ry + ch * 0.5, cw * 0.28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(rx + cw * 0.5, ry + ch * 0.5);
  ctx.lineTo(rx + cw * 0.5 + offX * 0.18, ry + ch * 0.5 + offY * 0.22);
  ctx.stroke();
}

function _drawCruiseLiner(ctx, s, offX, offY, lw) {
  // Lower white hull
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-s * 0.95, -s * 0.38);
  ctx.lineTo(s * 0.55, -s * 0.38);
  ctx.quadraticCurveTo(s * 1.15, 0, s * 0.55, s * 0.38);
  ctx.lineTo(-s * 0.95, s * 0.38);
  ctx.closePath();
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.stroke();

  // Mid white deck
  ctx.beginPath();
  ctx.roundRect(-s * 0.85 + offX * 0.45, -s * 0.34 + offY * 0.45, s * 1.5, s * 0.68, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.stroke();

  // Upper lido deck + turquoise pool + red funnel
  ctx.beginPath();
  ctx.roundRect(-s * 0.65 + offX * 0.85, -s * 0.26 + offY * 0.85, s * 1.1, s * 0.52, 16);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-s * 0.1 + offX * 0.85, -s * 0.12 + offY * 0.85, s * 0.36, s * 0.24);

  ctx.beginPath();
  ctx.ellipse(-s * 0.42 + offX, offY, s * 0.14, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.stroke();
}

function _drawMountain(ctx, s, offX, offY, lw) {
  const apexX = offX * 0.95;
  const apexY = offY * 0.95;
  const pts = [
    [-s * 0.95, s * 0.25],
    [-s * 0.4, -s * 0.78],
    [s * 0.65, -s * 0.55],
    [s * 0.92, s * 0.35],
    [0, s * 0.85],
  ];
  const shades = ['#64748b', '#94a3b8', '#475569', '#334155', '#475569'];

  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(apexX, apexY);
    ctx.closePath();
    ctx.fillStyle = shades[i];
    ctx.fill();
    ctx.stroke();
  }

  // Crisp snow cap
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const sx = apexX + (p[0] - apexX) * 0.38;
    const sy = apexY + (p[1] - apexY) * 0.38;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
}

function _drawVolcano(ctx, s, offX, offY, lw, time) {
  const apexX = offX * 0.9;
  const apexY = offY * 0.9;

  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  // Basalt cone
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = '#451a03';
  ctx.fill();
  ctx.stroke();

  // Sloped cone walls
  ctx.beginPath();
  ctx.moveTo(-s * 0.92, 0);
  ctx.lineTo(apexX - s * 0.36, apexY);
  ctx.lineTo(apexX + s * 0.36, apexY);
  ctx.lineTo(s * 0.92, 0);
  ctx.arc(0, 0, s * 0.92, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = '#78350f';
  ctx.fill();
  ctx.stroke();

  // Glowing caldera rim
  ctx.beginPath();
  ctx.ellipse(apexX, apexY, s * 0.38, s * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#292524';
  ctx.fill();
  ctx.stroke();

  const pulse = 0.85 + Math.sin(time * 5) * 0.15;
  ctx.beginPath();
  ctx.ellipse(apexX, apexY, s * 0.25 * pulse, s * 0.19 * pulse, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f97316';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(apexX, apexY, s * 0.13 * pulse, s * 0.1 * pulse, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
}

function _drawRocketPad(ctx, s, offX, offY, lw) {
  // Concrete launchpad base
  _drawExtrudedBox(ctx, -s * 0.78, -s * 0.78, s * 1.56, s * 1.56, offX * 0.2, offY * 0.2, '#94a3b8', '#64748b', '#475569', lw);
  // Gantry tower
  _drawExtrudedBox(ctx, -s * 0.62, -s * 0.3, s * 0.36, s * 0.5, offX * 0.78, offY * 0.78, '#ef4444', '#dc2626', '#991b1b', lw);

  // Rocket fuselage extruded skyward
  const rx = offX;
  const ry = offY;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, 0);
  ctx.lineTo(rx - s * 0.2, ry);
  ctx.lineTo(rx + s * 0.2, ry);
  ctx.lineTo(s * 0.24, 0);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.stroke();

  // Red nosecone cap
  ctx.beginPath();
  ctx.arc(rx, ry, s * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.stroke();
}

function _drawSatellite(ctx, s, offX, offY, lw, time) {
  const cx = offX * 0.75;
  const cy = offY * 0.75;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 0.8) * 0.12);

  // Solar wings
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.rect(sx > 0 ? s * 0.28 : -s * 1.05, -s * 0.28, s * 0.77, s * 0.56);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = lw * 0.5;
    ctx.strokeRect(sx > 0 ? s * 0.34 : -s * 0.99, -s * 0.22, s * 0.65, s * 0.44);
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
  }

  // Golden foil body
  ctx.beginPath();
  ctx.roundRect(-s * 0.3, -s * 0.32, s * 0.6, s * 0.64, 14);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.stroke();

  // Dish antenna
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function _drawMoon(ctx, s, offX, offY, lw, time) {
  const mx = offX * 0.35;
  const my = offY * 0.35;
  const r = s * 0.92;

  // Atmospheric orbital glow
  const glow = ctx.createRadialGradient(mx, my, r * 0.85, mx, my, r * 1.25);
  glow.addColorStop(0, 'rgba(226, 232, 240, 0.35)');
  glow.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(mx, my, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Moon sphere
  const sphere = ctx.createRadialGradient(mx - r * 0.3, my - r * 0.3, r * 0.1, mx, my, r);
  sphere.addColorStop(0, '#f8fafc');
  sphere.addColorStop(0.65, '#cbd5e1');
  sphere.addColorStop(1, '#64748b');

  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fillStyle = sphere;
  ctx.fill();
  ctx.stroke();

  // Shaded craters
  const craters = [
    [-0.32, -0.24, 0.22],
    [0.28, -0.18, 0.16],
    [0.18, 0.34, 0.26],
    [-0.28, 0.38, 0.14],
    [0.02, -0.48, 0.12],
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(mx + cx * r, my + cy * r, cr * r, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = lw * 0.55;
    ctx.stroke();
  }

  // Orbiting subtle glint ring
  ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + Math.sin(time * 2.5) * 0.15})`;
  ctx.lineWidth = lw * 0.8;
  ctx.beginPath();
  ctx.ellipse(mx, my, r * 1.15, r * 0.36, -0.35, 0, Math.PI * 2);
  ctx.stroke();
}
