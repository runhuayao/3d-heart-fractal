import React, { useRef, useEffect, useState, useCallback } from 'react';
import './App.css';

interface Heart {
  P: [number, number, number];
  N: [number, number, number];
  T1: [number, number, number];
  T2: [number, number, number];
  size: number;
  color: [number, number, number, number];
}

interface Camera {
  C: [number, number, number];
  F: [number, number, number];
  R: [number, number, number];
  U: [number, number, number];
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [uSteps, setUSteps] = useState(60);
  const [vSteps, setVSteps] = useState(160);
  const [heartSize, setHeartSize] = useState(0.06);
  const [spin, setSpin] = useState(true);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [camR, setCamR] = useState(85);
  const [camPhi, setCamPhi] = useState(0.6);
  const [camTheta, setCamTheta] = useState(0.2);
  const [dragging, setDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  // 数学工具函数
  const sub = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
    a[0] - b[0], a[1] - b[1], a[2] - b[2]
  ];
  const add = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
    a[0] + b[0], a[1] + b[1], a[2] + b[2]
  ];
  const mul = (a: [number, number, number], s: number): [number, number, number] => [
    a[0] * s, a[1] * s, a[2] * s
  ];
  const dot = (a: [number, number, number], b: [number, number, number]): number => 
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const len = (a: [number, number, number]): number => Math.hypot(a[0], a[1], a[2]);
  const norm = (a: [number, number, number]): [number, number, number] => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

  // 参数化爱心函数
  const paramHeart = (u: number, v: number): [number, number, number] => {
    const x = Math.sin(u) * (15 * Math.sin(v) - 4 * Math.sin(3 * v));
    const y = 8 * Math.cos(u);
    const z = Math.sin(u) * (15 * Math.cos(v) - 5 * Math.cos(2 * v) - 2 * Math.cos(3 * v) - Math.cos(v));
    return [x, y, z];
  };

  // 计算法向量
  const paramNormal = (u: number, v: number): [number, number, number] => {
    const h = 1e-3;
    const pu1 = paramHeart(u + h, v);
    const pu2 = paramHeart(u - h, v);
    const pv1 = paramHeart(u, v + h);
    const pv2 = paramHeart(u, v - h);
    const Pu = mul(sub(pu1, pu2), 1 / (2 * h));
    const Pv = mul(sub(pv1, pv2), 1 / (2 * h));
    return norm(cross(Pu, Pv));
  };

  // 创建2D爱心形状
  const makeHeart2DShape = (n = 40, scale = 1): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 * Math.PI;
      const x = 16 * Math.pow(Math.sin(t), 3) * scale;
      const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
      pts.push([x, y]);
    }
    return pts;
  };

  const heart2d = makeHeart2DShape(36, 0.06);

  // HSL转RGB
  const hslToRgb = (h: number, s: number, l: number): [number, number, number, number] => {
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => {
      const k = (n + h * 12) % 12;
      const c = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
      return Math.round(255 * c);
    };
    return [f(0), f(8), f(4), 255];
  };

  // 构建爱心数组
  const buildHearts = useCallback((U: number, V: number, heartSize: number) => {
    const newHearts: Heart[] = [];
    const eps = 1e-3;
    const Uv = Math.max(1, Math.floor(U));
    const Vv = Math.max(1, Math.floor(V));
    
    for (let iu = 0; iu < Uv; iu++) {
      const u = eps + (iu / (Uv - 1 || 1)) * (Math.PI - 2 * eps);
      for (let iv = 0; iv < Vv; iv++) {
        const v = (iv / Vv) * Math.PI * 2;
        const P = paramHeart(u, v);
        const N = paramNormal(u, v);
        let up: [number, number, number] = [0, 1, 0];
        if (Math.abs(dot(N, up)) > 0.95) up = [1, 0, 0];
        const T1 = norm(cross(N, up));
        const T2 = cross(T1, N);
        const hue = ((iv / Vv + iu / Uv) * 0.5) % 1;
        const color = hslToRgb(hue, 0.7, 0.55);
        newHearts.push({ P, N, T1, T2, size: heartSize, color });
      }
    }
    setHearts(newHearts);
  }, []);

  // 获取相机参数
  const getCamera = (): Camera => {
    const ex = camR * Math.cos(camTheta) * Math.sin(camPhi);
    const ey = camR * Math.sin(camTheta);
    const ez = camR * Math.cos(camTheta) * Math.cos(camPhi);
    const C: [number, number, number] = [ex, ey, ez];
    const F = norm(mul(C, -1));
    let up: [number, number, number] = [0, 1, 0];
    if (Math.abs(dot(F, up)) > 0.999) up = [1, 0, 0];
    const R = norm(cross(F, up));
    const U = cross(R, F);
    return { C, F, R, U };
  };

  // 投影函数
  const project = (pt: [number, number, number], cam: Camera, w: number, h: number, fov = 45): [number, number, number] | null => {
    const p = sub(pt, cam.C);
    const x = dot(p, cam.R);
    const y = dot(p, cam.U);
    const z = dot(p, cam.F);
    if (z <= 1e-3) return null;
    const aspect = w / h;
    const f = 1 / Math.tan((fov * Math.PI) / 360);
    const ndcX = (f / aspect) * (x / z);
    const ndcY = f * (y / z);
    const sx = (ndcX * 0.5 + 0.5) * w;
    const sy = (-ndcY * 0.5 + 0.5) * h;
    return [sx, sy, z];
  };

  // 绘制函数
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    
    canvas.width = w;
    canvas.height = h;
    
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    
    const cam = getCamera();
    const list: { it: Heart; z: number }[] = [];
    
    for (const it of hearts) {
      const center = project(it.P, cam, w, h);
      if (!center) continue;
      list.push({ it, z: center[2] });
    }
    
    list.sort((a, b) => b.z - a.z);
    
    for (const { it } of list) {
      const { P, T1, T2, size, color } = it;
      const r = color;
      
      ctx.beginPath();
      for (let i = 0; i < heart2d.length; i++) {
        const xy = heart2d[i];
        const pt = add(P, add(mul(T1, xy[0] * size), mul(T2, xy[1] * size)));
        const sp = project(pt, cam, w, h);
        if (!sp) continue;
        if (i === 0) ctx.moveTo(sp[0], sp[1]);
        else ctx.lineTo(sp[0], sp[1]);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(${r[0]},${r[1]},${r[2]},1)`;
      ctx.fill();
    }
  }, [hearts, camR, camPhi, camTheta]);

  // 鼠标事件处理
  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setLastPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastPos.x;
    const dy = e.clientY - lastPos.y;
    setLastPos({ x: e.clientX, y: e.clientY });
    setCamPhi(prev => prev - dx * 0.005);
    setCamTheta(prev => Math.max(-1.2, Math.min(1.2, prev - dy * 0.005)));
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    setCamR(prev => {
      const newR = prev * (1 + (e.deltaY > 0 ? 0.08 : -0.08));
      return Math.max(20, Math.min(200, newR));
    });
  };

  // 导出PNG
  const exportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = 'heart.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  // 高密度预设
  const setHighDensity = () => {
    setUSteps(100);
    setVSteps(260);
    setHeartSize(0.055);
  };

  // 初始化和更新
  useEffect(() => {
    buildHearts(uSteps, vSteps, heartSize);
  }, [uSteps, vSteps, heartSize, buildHearts]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  useEffect(() => {
    let animationId: number;
    const animate = () => {
      if (spin) {
        setCamPhi(prev => prev + 0.002);
      }
      draw();
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animationId);
  }, [draw, spin]);

  return (
    <div className="app">
      <canvas
        ref={canvasRef}
        className="canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
      <div className="ui">
        <h1>3D Heart of Hearts</h1>
        <div className="row">
          <label>u steps</label>
          <input
            type="range"
            min="20"
            max="120"
            value={uSteps}
            onChange={(e) => setUSteps(Number(e.target.value))}
          />
          <span>{uSteps}</span>
        </div>
        <div className="row">
          <label>v steps</label>
          <input
            type="range"
            min="60"
            max="300"
            value={vSteps}
            onChange={(e) => setVSteps(Number(e.target.value))}
          />
          <span>{vSteps}</span>
        </div>
        <div className="row">
          <label>heart size</label>
          <input
            type="range"
            min="0.03"
            max="0.12"
            step="0.001"
            value={heartSize}
            onChange={(e) => setHeartSize(Number(e.target.value))}
          />
          <span>{heartSize.toFixed(3)}</span>
        </div>
        <div className="row">
          <label>spin</label>
          <input
            type="checkbox"
            checked={spin}
            onChange={(e) => setSpin(e.target.checked)}
          />
          <span></span>
        </div>
        <div className="btns">
          <button onClick={exportPNG}>导出 PNG</button>
          <button onClick={setHighDensity}>高密度预设</button>
        </div>
      </div>
    </div>
  );
}

export default App;