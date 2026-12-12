(() => {
  'use strict';

  const themes = [
    { ground: '#192c2b', shaded: '#203531', contour: '#2d4a41', water: '#15394a', bank: '#407075' },
    { ground: '#162c29', shaded: '#243e33', contour: '#34564a', water: '#17394a', bank: '#4c7478' },
    { ground: '#33282d', shaded: '#423337', contour: '#5d4347', water: null, bank: null },
  ];
  const routeColor = '#ffd277';
  const hazardColor = '#ff9b79';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const byZ = (a, b) => a.z - b.z;

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function path(ctx, points) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      if (i === 0) ctx.moveTo(points[i][0], points[i][1]);
      else ctx.lineTo(points[i][0], points[i][1]);
    }
  }

  function roadProjection(world, ride, theme, map) {
    const ahead = clamp(77 + Math.abs(ride.speed) * 1.9, 77, 143);
    const behind = Math.round(ahead * .36);
    const nearZ = ride.z - behind - 4;
    const farZ = ride.z + ahead + 4;
    const playerRoad = world.road(ride.z, theme);
    const roadWidth = typeof world.width === 'function' ? world.width : () => 4.56;
    const roadPoints = [];
    for (let z = nearZ; z <= farZ + 1.5; z += 1.5) {
      roadPoints.push({ z, x: world.road(z, theme), width: roadWidth(z, theme) });
    }
    const extent = Math.max(26, ...roadPoints.map(point => Math.abs(point.x - playerRoad)));
    const acrossScale = (map.w * .35) / extent;
    const laneScale = map.w * .009;
    const depthScale = map.h / (ahead + behind);
    const playerY = map.y + ahead * depthScale;
    const along = z => playerY - (z - ride.z) * depthScale;
    const place = (z, lane) => [
      map.x + map.w / 2 + (world.road(z, theme) - playerRoad) * acrossScale + lane * laneScale,
      along(z),
    ];
    const edge = plannedLane => roadPoints.map(point => [
      map.x + map.w / 2 + (point.x - playerRoad) * acrossScale + plannedLane(point) * laneScale,
      along(point.z),
    ]);
    const laneOf = thing => Number.isFinite(thing.lane) ? thing.lane :
      (thing.x - world.road(thing.z, theme)) / Math.hypot(1, world.slope(thing.z, theme));
    return { ahead, behind, place, edge, laneOf };
  }

  function drawLand(ctx, projection, map, palette, theme) {
    const { x, y, w, h } = map;
    ctx.fillStyle = palette.ground;
    ctx.fillRect(x, y, w, h);

    path(ctx, projection.edge(point => -9.7 - 1.8 * Math.sin(point.z * .062)));
    ctx.lineTo(x - 3, y - 8);
    ctx.lineTo(x - 3, y + h + 8);
    ctx.closePath();
    ctx.fillStyle = palette.shaded;
    ctx.fill();
    ctx.lineWidth = .62;
    ctx.strokeStyle = palette.contour;
    for (const offset of [-31, -22, -15, 17, 25, 32]) {
      if (theme !== 2 && offset > 0) continue;
      path(ctx, projection.edge(point => offset + 2.4 * Math.sin(point.z * .089 + offset * .4)));
      ctx.stroke();
    }

    if (palette.water) {
      const bank = projection.edge(point => 10 + 1.75 * Math.sin(point.z * .11));
      path(ctx, bank);
      ctx.lineTo(x + w + 4, y - 8);
      ctx.lineTo(x + w + 4, y + h + 8);
      ctx.closePath();
      ctx.fillStyle = palette.water;
      ctx.fill();
      path(ctx, bank);
      ctx.strokeStyle = palette.bank;
      ctx.lineWidth = 1;
      ctx.stroke();
      for (const offset of [13.4, 18, 24]) {
        path(ctx, projection.edge(point => offset + 1.35 * Math.sin(point.z * .1 + offset)));
        ctx.strokeStyle = '#6d99ac29';
        ctx.lineWidth = .64;
        ctx.stroke();
      }
    }
  }

  function drawRoad(ctx, projection) {
    const left = projection.edge(point => -point.width);
    const right = projection.edge(point => point.width);
    path(ctx, left.concat(right.slice().reverse()));
    ctx.closePath();
    ctx.strokeStyle = '#101c24';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#4b5a60';
    ctx.fill();
    ctx.strokeStyle = '#7c8f8c';
    ctx.lineWidth = .82;
    ctx.stroke();

    path(ctx, projection.edge(() => 0));
    ctx.strokeStyle = '#d5d0b65c';
    ctx.lineWidth = .8;
    ctx.setLineDash([2.1, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function pairMarker(ctx, x, y, coin, scale = 1) {
    if (coin) {
      ctx.beginPath();
      ctx.arc(x, y, 2 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0aa';
      ctx.fill();
      ctx.strokeStyle = '#492e16';
      ctx.lineWidth = .65;
      ctx.stroke();
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#411d16';
    ctx.lineWidth = 2;
    ctx.strokeRect(-2.7 * scale, -2.7 * scale, 5.4 * scale, 5.4 * scale);
    ctx.fillStyle = hazardColor;
    ctx.fillRect(-2.7 * scale, -2.7 * scale, 5.4 * scale, 5.4 * scale);
    ctx.fillStyle = '#653123';
    ctx.fillRect(-.85 * scale, -.85 * scale, 1.7 * scale, 1.7 * scale);
    ctx.restore();
  }

  function drawGuidance(ctx, projection, ride, objects) {
    // Short gaps are part of the same coin trail. A long gap leaves room for a hazard.
    const coins = objects.filter(thing => thing.kind === 'coin' && thing.z >= ride.z - 1).sort(byZ);
    const groups = [];
    for (const coin of coins) {
      const lastGroup = groups.at(-1);
      if (!lastGroup || coin.z - lastGroup.at(-1).z > 22) groups.push([coin]);
      else lastGroup.push(coin);
    }
    for (const group of groups) {
      if (group.length < 2) continue;
      const points = [projection.place(group[0].z, projection.laneOf(group[0]))];
      for (let i = 1; i < group.length; i++) {
        const from = group[i - 1], to = group[i];
        const lane = projection.laneOf(from), next = projection.laneOf(to);
        const steps = Math.ceil((to.z - from.z) / 2);
        for (let j = 1; j <= steps; j++) {
          const part = j / steps;
          points.push(projection.place(from.z + (to.z - from.z) * part, lane + (next - lane) * part));
        }
      }
      path(ctx, points);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffab4959';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = routeColor;
      ctx.stroke();
    }

    for (const thing of objects) {
      const [x, y] = projection.place(thing.z, projection.laneOf(thing));
      pairMarker(ctx, x, y, thing.kind === 'coin');
    }
  }

  function drawVehicle(ctx, projection, ride) {
    const [x, y] = projection.place(ride.z, projection.laneOf(ride));
    ctx.beginPath();
    ctx.arc(x, y, 8.7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffda8d2b';
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ride.direction);
    path(ctx, [[0, -7.2], [5.2, 5.2], [0, 3], [-5.2, 5.2]]);
    ctx.closePath();
    ctx.strokeStyle = '#12232a';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#fff7df';
    ctx.fill();
    ctx.restore();
  }

  function drawHeader(ctx, w) {
    ctx.strokeStyle = '#e9c789a8';
    ctx.lineWidth = 1;
    path(ctx, [[9.5, 14.5], [12, 10], [14.5, 14.5], [12, 13.5], [9.5, 14.5]]);
    ctx.stroke();
    ctx.font = '700 10px "Avenir Next", "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff4d9';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GPS', 20, 12.5);
    ctx.textAlign = 'right';
    ctx.font = '600 9px "Avenir Next", sans-serif';
    ctx.fillStyle = '#abc2c4';
    ctx.fillText('N', w - 10, 12.5);
    path(ctx, [[w - 21, 15], [w - 21, 9], [w - 23.2, 11.3], [w - 21, 9], [w - 18.8, 11.3]]);
    ctx.strokeStyle = '#abc2c4';
    ctx.stroke();
  }

  function drawFooter(ctx, w, h, ride, projection, objects) {
    const next = objects.filter(thing => thing.z >= ride.z).sort(byZ);
    const hazard = next.find(thing => thing.kind !== 'coin');
    const coin = next.find(thing => thing.kind === 'coin');
    // Keep a nearby obstacle visible even while driving through a coin trail.
    const target = hazard && (!coin || hazard.z - ride.z < 36) ? hazard : coin || hazard;
    const y = h - 11;
    if (!target || target.z - ride.z > projection.ahead + 4) {
      ctx.font = '600 9.5px "Avenir Next", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c2d4cf';
      ctx.fillText('Road ahead', 10, y);
      return;
    }
    const isCoin = target.kind === 'coin';
    pairMarker(ctx, 12.5, y, isCoin, 1.12);
    ctx.textAlign = 'left';
    ctx.fillStyle = isCoin ? '#ffe6ae' : '#ffc2ae';
    ctx.font = '600 9.5px "Avenir Next", "Trebuchet MS", sans-serif';
    ctx.fillText(isCoin ? 'Coin trail' : 'Obstacle ahead', 22, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f5f2e8';
    ctx.fillText(Math.round(Math.hypot(target.x - ride.x, target.z - ride.z)) + ' m', w - 10, y);
  }

  function drawNavigator(canvas, ride, theme, objects = []) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 80 || h < 72) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const backingWidth = Math.round(w * dpr), backingHeight = Math.round(h * dpr);
    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = { x: 5, y: 23, w: w - 10, h: h - 46 };
    const palette = themes[theme] || themes[0];
    const projection = roadProjection(window.World, ride, theme, map);
    const visible = objects.filter(thing => thing.z > ride.z - projection.behind - 4 && thing.z < ride.z + projection.ahead + 4);
    ctx.setTransform(backingWidth / w, 0, 0, backingHeight / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    roundedRect(ctx, .5, .5, w - 1, h - 1, 13);
    ctx.fillStyle = '#10232cF2';
    ctx.fill();
    ctx.strokeStyle = '#edf4e450';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawHeader(ctx, w);
    ctx.save();
    roundedRect(ctx, map.x, map.y, map.w, map.h, 8);
    ctx.clip();
    drawLand(ctx, projection, map, palette, theme);
    drawRoad(ctx, projection);
    drawGuidance(ctx, projection, ride, visible);
    drawVehicle(ctx, projection, ride);
    ctx.restore();
    drawFooter(ctx, w, h, ride, projection, visible);
  }

  window.drawNavigator = drawNavigator;
})();
