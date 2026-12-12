(function () {
  'use strict';

  const finishes = [
    ['#782f17', '#db611c', '#ffa55e'],
    ['#151825', '#303743', '#6a7588'],
    ['#68798d', '#aebfd0', '#e6edf2'],
    ['#3e5b24', '#8cba3a', '#d1eb72'],
    ['#651f2c', '#b93640', '#f37e75'],
    ['#776246', '#c4ad81', '#f7deb6'],
    ['#7b5329', '#c7923b', '#f4ce72'],
    ['#6b2130', '#da3041', '#ff8183'],
    ['#1a514e', '#328d88', '#9ce5d0'],
    ['#85521d', '#e1a435', '#ffe089'],
  ];
  const tau = Math.PI * 2;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function tone(ctx, x0, y0, x1, y1, stops) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [position, color] of stops) gradient.addColorStop(position, color);
    return gradient;
  }

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function fill(ctx, color) {
    ctx.fillStyle = color;
    ctx.fill();
  }

  function stroke(ctx, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function arc(ctx, x, y, radius, start, end, color, width) {
    ctx.beginPath();
    ctx.arc(x, y, radius, start, end);
    stroke(ctx, color, width);
  }

  function circle(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    fill(ctx, color);
  }

  function line(ctx, x, y, xx, yy, color, width) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(xx, yy);
    stroke(ctx, color, width);
  }

  function sheen(ctx, x, y, width, height) {
    ctx.beginPath();
    ctx.moveTo(x, y + height * .10);
    ctx.bezierCurveTo(x + width * .34, y + height * .27, x + width * .65, y + height * .34, x + width, y + height * .22);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    fill(ctx, tone(ctx, x, y, x, y + height * .37, [[0, '#c0d7e338'], [1, '#c0d7e300']]));
  }

  function dial(ctx, x, y, r, settings) {
    const { max, value, accent, label, readout, braking, rpmFraction } = settings;
    const start = Math.PI * .78;
    const sweep = Math.PI * 1.44;
    const intervals = label === 'RPM' ? 24 : 22;
    const majorEvery = label === 'RPM' ? 8 : 5;

    circle(ctx, x, y + r * .077, r * 1.10, '#010508a8');
    circle(ctx, x, y, r * 1.04, tone(ctx, x, y - r, x, y + r, [[0, '#99a5a6'], [.19, '#41474a'], [.49, '#1f272e'], [1, '#73767a']]));
    circle(ctx, x, y, r * .966, '#131c22');
    circle(ctx, x, y, r * .918, tone(ctx, x, y - r, x, y + r, [[0, '#1b2c33'], [.64, '#081318'], [1, '#0c191f']]));
    arc(ctx, x, y, r * .878, start, start + sweep, '#b7c2c63d', r * .019);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 ' + Math.max(7, r * .175) + 'px system-ui';
    for (let i = 0; i <= intervals; i++) {
      const angle = start + sweep * i / intervals;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const major = i % majorEvery === 0;
      const inner = major ? .735 : .803;
      const color = i >= intervals * .82 ? accent : major ? '#e3e6d6' : '#a0aaaba1';
      line(ctx, x + cos * r * inner, y + sin * r * inner, x + cos * r * .86, y + sin * r * .86, color, r * (major ? .028 : .016));
      if (major) {
        ctx.fillStyle = '#c9d4cf';
        ctx.fillText(String(Math.round(max * i / intervals)), x + cos * r * .60, y + sin * r * .60);
      }
    }

    const angle = start + sweep * clamp(value / max, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    line(ctx, -.15 * r, r * .045, .77 * r, r * .045, '#01090dce', r * .07);
    ctx.beginPath();
    ctx.moveTo(-.17 * r, .042 * r);
    ctx.lineTo(.79 * r, 0);
    ctx.lineTo(-.17 * r, -.042 * r);
    ctx.closePath();
    fill(ctx, '#ff805a');
    ctx.restore();
    circle(ctx, x, y, r * .095, '#57656b');
    circle(ctx, x, y, r * .064, '#1e292d');

    ctx.font = '650 ' + Math.max(6, r * .135) + 'px system-ui';
    ctx.fillStyle = '#aebcbb';
    ctx.fillText(label, x, y + r * .285);
    if (readout != null) {
      roundedRect(ctx, x - r * .396, y + r * .426, r * .792, r * .322, r * .06);
      fill(ctx, '#0b1114');
      stroke(ctx, '#6b838353', r * .016);
      ctx.font = '700 ' + Math.max(9, r * .257) + 'px monospace';
      ctx.fillStyle = braking ? '#ffb782' : '#b9e3d1';
      const display = typeof readout === 'number' ? String(Math.round(readout)).padStart(2, '0') : readout;
      ctx.fillText(display, x, y + r * .590);
    }
    arc(ctx, x, y, r * .92, 3.61, 5.58, '#e1f4fc37', r * .017);
    arc(ctx, x, y, r * 1.02, .53, 2.54, '#cad5d43d', r * .017);
    if (rpmFraction > 0) {
      arc(ctx, x, y, r * .93, start, start + sweep * clamp(rpmFraction, 0, 1), accent, r * .037);
    }
  }

  function windshield(ctx, w, h, openTop) {
    const thickness = Math.min(w * .028, h * .036);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side === -1 ? 0 : w, 0);
      ctx.scale(-side, 1);
      ctx.beginPath();
      ctx.moveTo(w * .104, -h * .025);
      ctx.lineTo(w * .104 + thickness, -h * .025);
      ctx.bezierCurveTo(w * .075 + thickness * .9, h * .21, w * .04 + thickness, h * .51, w * .027 + thickness, h * .771);
      ctx.lineTo(-thickness * .40, h * .84);
      ctx.bezierCurveTo(w * .025, h * .59, w * .06, h * .22, w * .104, -h * .025);
      ctx.closePath();
      fill(ctx, tone(ctx, 0, 0, w * .105, h * .65, [[0, '#263638d9'], [.31, '#1b282cf2'], [.68, '#2b3639'], [1, '#091419']]));

      ctx.beginPath();
      ctx.moveTo(w * .104 + thickness, -h * .025);
      ctx.bezierCurveTo(w * .075 + thickness * .9, h * .21, w * .04 + thickness, h * .51, w * .027 + thickness, h * .771);
      stroke(ctx, '#9aa49e51', Math.max(1, thickness * .082));
      ctx.restore();
    }
    if (openTop) return;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * .012);
    ctx.bezierCurveTo(w * .69, h * .046, w * .31, h * .046, 0, h * .012);
    ctx.closePath();
    fill(ctx, tone(ctx, 0, 0, 0, h * .04, [[0, '#111d22'], [.8, '#283438'], [1, '#2e393b']]));

    const mirrorWidth = Math.min(w * .15, h * .29);
    const mirrorHeight = Math.min(h * .060, w * .047);
    const mirrorY = h * .062;
    const mirrorX = (w - mirrorWidth) / 2;
    line(ctx, w * .50, h * .021, w * .50, mirrorY + mirrorHeight * .35, '#21292c', Math.max(3, mirrorHeight * .21));
    roundedRect(ctx, mirrorX, mirrorY, mirrorWidth, mirrorHeight, mirrorHeight * .28);
    fill(ctx, '#121d22');
    stroke(ctx, '#7483854d', Math.max(1, mirrorHeight * .051));
    roundedRect(ctx, mirrorX + mirrorHeight * .091, mirrorY + mirrorHeight * .093,
      mirrorWidth - mirrorHeight * .182, mirrorHeight * .814, mirrorHeight * .18);
    fill(ctx, tone(ctx, mirrorX, mirrorY, mirrorX, mirrorY + mirrorHeight, [[0, '#95afbd8a'], [.52, '#475c64'], [.56, '#2d4249'], [1, '#43585b']]));
    sheen(ctx, mirrorX + mirrorHeight * .17, mirrorY + mirrorHeight * .17, mirrorWidth - mirrorHeight * .34, mirrorHeight);
  }

  function hood(ctx, w, h, colors, index) {
    ctx.beginPath();
    ctx.moveTo(w * .076, h * .752);
    ctx.bezierCurveTo(w * .127, h * .724, w * .190, h * .674, w * .261, h * .663);
    ctx.bezierCurveTo(w * .385, h * .646, w * .615, h * .646, w * .739, h * .663);
    ctx.bezierCurveTo(w * .810, h * .674, w * .873, h * .724, w * .924, h * .752);
    ctx.lineTo(w * .935, h * .795);
    ctx.lineTo(w * .065, h * .795);
    ctx.closePath();
    fill(ctx, tone(ctx, 0, h * .648, 0, h * .805, [[0, colors[2]], [.16, colors[1]], [.60, colors[0]], [1, '#13181d']]));

    ctx.save();
    ctx.clip();
    const stripe = index === 2 ? '#353f60ac' : index === 6 ? '#fff1bb78' : null;
    if (stripe) {
      for (const offset of [-.037, .037]) {
        ctx.beginPath();
        ctx.moveTo(w * (.484 + offset), h * .647);
        ctx.lineTo(w * (.516 + offset), h * .647);
        ctx.lineTo(w * (.529 + offset * 1.7), h * .795);
        ctx.lineTo(w * (.471 + offset * 1.7), h * .795);
        ctx.closePath();
        fill(ctx, stripe);
      }
    }
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * (.50 + sign * .134), h * .655);
      ctx.quadraticCurveTo(w * (.50 + sign * .183), h * .703, w * (.50 + sign * .238), h * .781);
      stroke(ctx, '#ffe2bc44', Math.max(1, h * .0015));
    }
    ctx.restore();
  }

  function dashShape(ctx, w, h) {
    ctx.beginPath();
    ctx.moveTo(0, h * .787);
    ctx.bezierCurveTo(w * .14, h * .791, w * .24, h * .735, w * .345, h * .730);
    ctx.bezierCurveTo(w * .411, h * .715, w * .589, h * .715, w * .655, h * .730);
    ctx.bezierCurveTo(w * .76, h * .735, w * .86, h * .791, w, h * .787);
  }

  function vents(ctx, x, y, width, height) {
    roundedRect(ctx, x, y, width, height, height * .27);
    fill(ctx, '#0a1014');
    stroke(ctx, '#536063a3', Math.max(1, height * .039));
    for (let i = 1; i <= 5; i++) {
      line(ctx, x + width * .095, y + height * (i + .25) / 6.4,
        x + width * .905, y + height * (i + .25) / 6.4, i === 3 ? '#6c7474a3' : '#394648', height * .046);
    }
    line(ctx, x + width * .64, y + height * .24, x + width * .64, y + height * .76, '#677175', height * .082);
  }

  function dashboard(ctx, w, h, r, x, gaugeY) {
    dashShape(ctx, w, h);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    fill(ctx, tone(ctx, 0, h * .717, 0, h, [[0, '#39434a'], [.23, '#252e33'], [.50, '#1b242a'], [1, '#0b141c']]));
    dashShape(ctx, w, h);
    stroke(ctx, '#a8b4ad55', Math.max(1.2, h * .0024));

    for (const sign of [-1, 1]) {
      const yy = h * .812;
      const ventX = w * (sign < 0 ? .169 : .69);
      vents(ctx, ventX, yy, w * .14, h * .033);
      ctx.beginPath();
      ctx.moveTo(w * (.50 + sign * .165), h * .844);
      ctx.bezierCurveTo(w * (.50 + sign * .22), h * .854, w * (.50 + sign * .37), h * .895, w * (.50 + sign * .50), h * .863);
      stroke(ctx, '#7880826b', h * .0021);
      ctx.translate(0, h * .005);
      stroke(ctx, '#02070aac', h * .005);
      ctx.translate(0, -h * .005);
    }

    const podWidth = r * 2.47;
    const top = gaugeY - r * 1.23;
    ctx.beginPath();
    ctx.moveTo(x - podWidth * 1.13, gaugeY + r * 1.10);
    ctx.bezierCurveTo(x - podWidth * 1.04, gaugeY + r * .33, x - podWidth * .98, top, x - podWidth * .70, top);
    ctx.bezierCurveTo(x - podWidth * .42, top - r * .17, x + podWidth * .42, top - r * .17, x + podWidth * .70, top);
    ctx.bezierCurveTo(x + podWidth * .98, top, x + podWidth * 1.04, gaugeY + r * .33, x + podWidth * 1.13, gaugeY + r * 1.10);
    ctx.closePath();
    fill(ctx, tone(ctx, x, top, x, gaugeY + r, [[0, '#3a4447'], [.18, '#202a2e'], [.53, '#10191f'], [1, '#071219']]));
    stroke(ctx, '#8995954d', r * .035);
    roundedRect(ctx, x - podWidth * .902, gaugeY - r, podWidth * 1.804, r * 2.00, r * .79);
    fill(ctx, tone(ctx, x, gaugeY - r, x, gaugeY + r, [[0, '#060d11'], [.45, '#121d25'], [1, '#18232b']]));
  }

  function steeringWheel(ctx, x, y, r, steering, accent) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(steering * .72);

    const rim = tone(ctx, -r * .79, -r * .73, r * .62, r * .85, [
      [0, '#33444a'], [.28, '#1b272d'], [.63, '#10171c'], [1, '#090e14'],
    ]);
    arc(ctx, 0, r * .021, r * .918, 0, tau, '#020609c9', r * .204);

    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sign * r * .103, -r * .080);
      ctx.bezierCurveTo(sign * r * .32, -r * .13, sign * r * .62, -r * .283, sign * r * .819, -r * .321);
      ctx.lineTo(sign * r * .893, -r * .135);
      ctx.bezierCurveTo(sign * r * .60, -.055 * r, sign * r * .50, .102 * r, sign * r * .23, .147 * r);
      ctx.closePath();
      fill(ctx, tone(ctx, 0, -.34 * r, 0, .18 * r, [[0, '#6e7d80'], [.19, '#3b484f'], [.73, '#18252e'], [1, '#25313b']]));
      stroke(ctx, '#acb6b22a', r * .019);
      ctx.beginPath();
      ctx.moveTo(sign * r * .279, -.002 * r);
      ctx.quadraticCurveTo(sign * r * .49, -.121 * r, sign * r * .75, -.217 * r);
      stroke(ctx, '#adb8b849', r * .021);
    }
    ctx.beginPath();
    ctx.moveTo(-r * .162, r * .164);
    ctx.lineTo(r * .162, r * .164);
    ctx.lineTo(r * .116, r * .875);
    ctx.lineTo(-r * .116, r * .875);
    ctx.closePath();
    fill(ctx, tone(ctx, -r * .20, r * .3, r * .20, r * .3, [[0, '#222f36'], [.48, '#758085'], [1, '#263139']]));

    arc(ctx, 0, 0, r * .902, 0, tau, rim, r * .177);
    arc(ctx, 0, 0, r * .974, 3.70, 5.66, '#c6d9de4a', r * .015);
    arc(ctx, 0, 0, r * .828, .31, 2.90, '#788c8e64', r * .014);
    ctx.setLineDash([r * .021, r * .024]);
    arc(ctx, 0, 0, r * .854, .024, tau - .024, '#a8a9a065', r * .012);
    ctx.setLineDash([]);
    arc(ctx, 0, 0, r * .902, -1.605, -1.536, accent, r * .146);

    roundedRect(ctx, -r * .315, -r * .242, r * .630, r * .487, r * .179);
    fill(ctx, tone(ctx, 0, -r * .242, 0, r * .245, [[0, '#53616a'], [.36, '#313d45'], [1, '#151f27']]));
    stroke(ctx, '#8e9da360', r * .013);
    circle(ctx, 0, -r * .018, r * .094, '#0f171e');
    arc(ctx, 0, -r * .018, r * .088, 0, tau, '#607176a8', r * .013);
    ctx.beginPath();
    ctx.moveTo(-r * .045, -.038 * r);
    ctx.lineTo(.05 * r, -.052 * r);
    ctx.lineTo(.014 * r, .014 * r);
    ctx.closePath();
    fill(ctx, accent);
    ctx.restore();
  }

  function car(ctx, w, h, index, colors, speed, steering, braking, instruments) {
    const narrow = w / h < .85;
    const r = Math.min(h * .048, w * .077);
    const wheelRadius = Math.min(h * .122, w * .19);
    const x = w * .5;
    const gaugeY = h * .778 + (narrow ? r * .08 : 0);
    windshield(ctx, w, h, index === 4);
    hood(ctx, w, h, colors, index);
    dashboard(ctx, w, h, r, x, gaugeY);
    dial(ctx, x - r * 1.122, gaugeY, r, { max: 220, value: speed, accent: colors[2], label: 'KM/H', readout: speed, braking });
    dial(ctx, x + r * 1.122, gaugeY, r, {
      max: 9, value: instruments.rpm / 1000,
      accent: colors[2], label: 'RPM', readout: instruments.gear, braking,
    });
    steeringWheel(ctx, x, h * .948, wheelRadius, steering, colors[2]);
  }

  function bikeTank(ctx, span, h, colors, index) {
    ctx.beginPath();
    ctx.moveTo(-span * .64, h * .89);
    ctx.bezierCurveTo(-span * .46, h * .82, span * .46, h * .82, span * .64, h * .89);
    ctx.bezierCurveTo(span * .78, h * .91, span * .87, h * .963, span * 1.15, h * 1.026);
    ctx.lineTo(-span * 1.15, h * 1.026);
    ctx.bezierCurveTo(-span * .87, h * .963, -span * .78, h * .91, -span * .64, h * .89);
    ctx.closePath();
    fill(ctx, tone(ctx, -span * .25, h * .817, span * .11, h, [[0, colors[2]], [.29, colors[1]], [1, colors[0]]]));
    stroke(ctx, '#15090dbb', Math.max(1, span * .011));
    if (index === 8) {
      ctx.beginPath();
      ctx.moveTo(-span * .051, h * .855);
      ctx.lineTo(span * .051, h * .855);
      ctx.lineTo(span * .081, h);
      ctx.lineTo(-span * .081, h);
      ctx.closePath();
      fill(ctx, '#f7deb677');
    }
    ctx.save();
    ctx.translate(0, h * .947);
    ctx.scale(1, .55);
    circle(ctx, 0, 0, span * .13, '#3a4242');
    circle(ctx, 0, 0, span * .111, tone(ctx, 0, -span * .13, 0, span * .13, [[0, '#b5bbbc'], [.68, '#626e73'], [1, '#8a9a9e']]));
    roundedRect(ctx, -span * .045, -span * .022, span * .09, span * .045, span * .012);
    fill(ctx, '#3b474c');
    ctx.restore();
  }

  function handlebar(ctx, span, h, colors, index, speed, steering, braking, instruments) {
    const rise = index === 9 ? .043 : .020;
    const width = span * .097;
    const barY = h * .870;
    const steel = tone(ctx, 0, barY - span * .14, 0, barY + span * .10, [
      [0, '#d5dde0'], [.32, '#9ca9ad'], [.51, '#3c494f'], [.75, '#788587'], [1, '#131f24'],
    ]);
    for (const sign of [-1, 1]) {
      const turn = sign * steering;
      ctx.beginPath();
      ctx.moveTo(sign * span * .24, barY + width * .92);
      ctx.bezierCurveTo(sign * span * .32, barY + span * .29, sign * span * .83, barY + span * .09,
        sign * span * (.83 + turn * .08), barY - h * rise);
      stroke(ctx, '#122027', width * .29);

      ctx.beginPath();
      ctx.moveTo(sign * span * .13, barY + width * .61);
      ctx.quadraticCurveTo(sign * span * .37, barY + width, sign * span * .49, barY - width * .19);
      ctx.quadraticCurveTo(sign * span * .68, barY - h * rise, sign * span * (.94 + turn * .073), barY - h * rise - width * .22);
      stroke(ctx, '#17222a', width * .92);
      stroke(ctx, steel, width * .66);

      ctx.save();
      ctx.translate(sign * span * (.93 + turn * .073), barY - h * rise - width * .37);
      ctx.rotate(sign * -.12);
      ctx.beginPath();
      ctx.moveTo(sign * width * -.74, -width * .67);
      ctx.quadraticCurveTo(sign * width * 1.13, -width * 1.91, sign * width * 2.47, -width * .91);
      stroke(ctx, braking && sign > 0 ? '#b7bec0' : '#737f82', width * .17);
      roundedRect(ctx, -width * 1.44, -width * .60, width * 3.55, width * 1.22, width * .34);
      fill(ctx, tone(ctx, 0, -width * .61, 0, width * .63, [[0, '#4c5a5f'], [.35, '#2d393e'], [.63, '#141e23'], [1, '#273239']]));
      stroke(ctx, '#080f13', width * .12);
      for (let i = 0; i < 10; i++) {
        const xx = -width * 1.11 + width * .31 * i;
        line(ctx, xx, -width * .31, xx, width * .31, '#6c797c46', width * .043);
      }
      ctx.restore();
    }
    roundedRect(ctx, -span * .29, barY - span * .015, span * .58, span * .205, span * .056);
    fill(ctx, tone(ctx, 0, barY - span * .015, 0, barY + span * .2, [[0, '#748185'], [.29, '#34434b'], [1, '#18262a']]));
    for (const sign of [-1, 1]) {
      circle(ctx, sign * span * .198, barY + span * .105, span * .042, '#a0a7a5');
      circle(ctx, sign * span * .198, barY + span * .105, span * .020, '#28363b');
    }
    const dialRadius = Math.min(h * .057, span * .30);
    dial(ctx, 0, h * .819, dialRadius, {
      max: 220, value: speed, accent: colors[2], label: 'KM/H · ' + instruments.gear,
      readout: speed, rpmFraction: instruments.rpm / instruments.redline, braking,
    });
  }

  function motorcycle(ctx, w, h, index, colors, speed, steering, braking, instruments) {
    const span = Math.min(w * .34, h * .30);
    const lower = tone(ctx, 0, h * .79, 0, h, [[0, '#08101900'], [.58, '#09111a5c'], [1, '#080f19b5']]);
    ctx.fillStyle = lower;
    ctx.fillRect(0, h * .79, w, h * .21);

    ctx.save();
    ctx.translate(w / 2, 0);
    bikeTank(ctx, span, h, colors, index);
    if (index === 7) {
      ctx.beginPath();
      ctx.moveTo(-span * .52, h * .852);
      ctx.bezierCurveTo(-span * .53, h * .798, -span * .42, h * .751, 0, h * .743);
      ctx.bezierCurveTo(span * .42, h * .751, span * .53, h * .798, span * .52, h * .852);
      ctx.closePath();
      fill(ctx, tone(ctx, 0, h * .742, 0, h * .854, [[0, '#80a6af37'], [.32, '#36576547'], [1, '#11303c91']]));
      stroke(ctx, '#afc1c56b', Math.max(1, span * .006));
    }
    handlebar(ctx, span, h, colors, index, speed, steering, braking, instruments);
    ctx.restore();
  }

  function drawCockpit(canvas, vehicleIndex, speedKmh, steering, _timeSeconds, braking, powertrain) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    const density = Math.min(window.devicePixelRatio || 1, 1.7, 2300 / w, 1500 / h);
    const width = Math.round(w * density);
    const height = Math.round(h * density);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const index = finishes[vehicleIndex] ? vehicleIndex : 0;
    const colors = finishes[index];
    const speed = Math.abs(speedKmh || 0);
    const turn = clamp(steering || 0, -1, 1);
    const gear = powertrain?.gear ?? 1;
    const engine = window.Motion?.profile(index);
    const instruments = {
      gear: gear < 0 ? 'R' : gear === 0 ? 'N' : String(gear),
      rpm: powertrain?.rpm ?? engine?.idle ?? 900,
      redline: engine?.redline ?? 7500,
    };
    if (index < 7) car(ctx, w, h, index, colors, speed, turn, braking, instruments);
    else motorcycle(ctx, w, h, index, colors, speed, turn, braking, instruments);
  }

  window.drawCockpit = drawCockpit;
})();
