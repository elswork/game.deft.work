import React, { useEffect } from 'react';
import { useRoomEngine } from '../../hooks/useRoomEngine';

export function RoomCanvas({
  role = 'analyst',
  theme = 'tech',
  gmEvents = {},
  onInteractPuzzle = () => {},
  onMapRegen = () => {}
}) {
  const {
    canvasRef,
    containerRef,
    playerPos,
    cameraOffset,
    tileMap,
    mapSize,
    regenTimerSeconds,
    nearbyHotSpot,
    setTouchDirection,
    triggerTouchAction,
    forceRegenMap
  } = useRoomEngine({ onInteractPuzzle, onMapRegen });

  // Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let startTime = performance.now();

    const render = (now) => {
      const time = now - startTime;

      // Handle Resolution & DPR Scaling
      const dpr = window.devicePixelRatio || 1;
      const displayWidth = container.clientWidth;
      const displayHeight = container.clientHeight;

      if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Clear Viewport Background
      let bgColor = '#050505';
      if (theme === 'magic') bgColor = '#120924';
      if (theme === 'neutral') bgColor = '#0f172a';
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, displayWidth, displayHeight);

      // 2. Apply Camera Transformation
      ctx.save();
      ctx.translate(-cameraOffset.x, -cameraOffset.y);

      // 3. Render Floor Grid
      const tileSize = mapSize.tileSize;
      let gridStroke = 'rgba(0, 255, 128, 0.08)';
      if (theme === 'magic') gridStroke = 'rgba(212, 175, 55, 0.08)';
      if (theme === 'neutral') gridStroke = 'rgba(255, 255, 255, 0.05)';

      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      for (let r = 0; r < mapSize.rows; r++) {
        for (let c = 0; c < mapSize.cols; c++) {
          ctx.strokeRect(c * tileSize, r * tileSize, tileSize, tileSize);
        }
      }

      // 4. Render Tilemap & Walls
      let wallFill = '#161b22';
      let wallStroke = '#38bdf8';
      if (theme === 'magic') {
        wallFill = '#2e1065';
        wallStroke = '#c084fc';
      } else if (theme === 'neutral') {
        wallFill = '#334155';
        wallStroke = '#64748b';
      }

      for (let r = 0; r < mapSize.rows; r++) {
        for (let c = 0; c < mapSize.cols; c++) {
          const tile = tileMap[r] ? tileMap[r][c] : 0;
          const x = c * tileSize;
          const y = r * tileSize;

          if (tile === 1) {
            // Wall block
            ctx.fillStyle = wallFill;
            ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
            ctx.strokeStyle = wallStroke;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 2, y + 2, tileSize - 4, tileSize - 4);

            // Wall inner texture lines
            ctx.fillStyle = wallStroke;
            ctx.fillRect(x + 6, y + 6, 4, 4);
            ctx.fillRect(x + tileSize - 10, y + tileSize - 10, 4, 4);
          } else if (tile >= 2) {
            // Hotspot tile rendering
            let hsColor = '#00f0ff';
            let hsLabel = 'HACK TERMINAL';
            if (tile === 3) {
              hsColor = '#00ff66';
              hsLabel = 'ENERGY MATRIX';
            } else if (tile === 4) {
              hsColor = '#ff9900';
              hsLabel = 'SAFE BOX';
            }

            const pulse = Math.sin(time / 200) * 4;

            // Draw glowing hotspot pad
            ctx.save();
            ctx.shadowColor = hsColor;
            ctx.shadowBlur = 15 + pulse;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

            ctx.strokeStyle = hsColor;
            ctx.lineWidth = 3;
            ctx.strokeRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

            // Draw center node icon
            ctx.fillStyle = hsColor;
            ctx.beginPath();
            ctx.arc(x + tileSize / 2, y + tileSize / 2, 14 + pulse / 2, 0, Math.PI * 2);
            ctx.fill();

            // Label text over hotspot
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(hsLabel, x + tileSize / 2, y - 6);
            ctx.restore();
          }
        }
      }

      // 5. Render Player Avatar
      const px = playerPos.x;
      const py = playerPos.y;
      let playerColor = '#00ff80'; // Hacker/Default cyan green
      if (role === 'analyst') playerColor = '#38bdf8'; // Analyst sky blue
      if (theme === 'magic') playerColor = '#facc15';

      ctx.save();
      ctx.shadowColor = playerColor;
      ctx.shadowBlur = 20;

      // Outer aura ring
      ctx.strokeStyle = playerColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.stroke();

      // Core avatar circle
      ctx.fillStyle = playerColor;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();

      // Directional arrow tip
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      if (playerPos.facing === 'up') {
        ctx.moveTo(px, py - 12);
        ctx.lineTo(px - 6, py + 4);
        ctx.lineTo(px + 6, py + 4);
      } else if (playerPos.facing === 'right') {
        ctx.moveTo(px + 12, py);
        ctx.lineTo(px - 4, py - 6);
        ctx.lineTo(px - 4, py + 6);
      } else if (playerPos.facing === 'left') {
        ctx.moveTo(px - 12, py);
        ctx.lineTo(px + 4, py - 6);
        ctx.lineTo(px + 4, py + 6);
      } else {
        // down
        ctx.moveTo(px, py + 12);
        ctx.lineTo(px - 6, py - 4);
        ctx.lineTo(px + 6, py - 4);
      }
      ctx.closePath();
      ctx.fill();

      // Role tag badge
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(role.toUpperCase(), px, py - 28);
      ctx.restore();

      // GM Omniscient mode: draw secondary player ghost position if needed
      if (role === 'gm') {
        const p2x = px + 120 * Math.sin(time / 2000);
        const p2y = py + 80 * Math.cos(time / 2000);
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.fillStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p2x, p2y, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText('HACKER (P2)', p2x, p2y - 22);
        ctx.restore();
      }

      // Proximity Prompt Floating Banner
      if (nearbyHotSpot) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;

        const bx = nearbyHotSpot.x;
        const by = nearbyHotSpot.y - 45;
        const bWidth = 240;
        const bHeight = 30;

        ctx.fillRect(bx - bWidth / 2, by - bHeight / 2, bWidth, bHeight);
        ctx.strokeRect(bx - bWidth / 2, by - bHeight / 2, bWidth, bHeight);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`PRESS [E] OR ACTION: ${nearbyHotSpot.title}`, bx, by + 4);
        ctx.restore();
      }

      // Restore camera matrix
      ctx.restore();

      // 6. GM Environmental Hazards (Screen Space Overlay)
      if (gmEvents.alarmActive) {
        const alpha = 0.15 + 0.1 * Math.sin(time / 150);
        ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`;
        ctx.fillRect(0, 0, displayWidth, displayHeight);

        ctx.fillStyle = '#ff3333';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ ALARM SYSTEM ACTIVE: EMERGENCY INJECTED BY GM', displayWidth / 2, 24);
      }

      if (gmEvents.fogActive) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        for (let i = 0; i < 5; i++) {
          const fx = (displayWidth * 0.2 * i + time * 0.02) % displayWidth;
          const fy = (displayHeight * 0.3 * i + Math.sin(time / 1000 + i) * 50) % displayHeight;
          ctx.beginPath();
          ctx.arc(fx, fy, 150, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (gmEvents.overloadActive) {
        ctx.fillStyle = 'rgba(0, 255, 255, 0.1)';
        for (let i = 0; i < 6; i++) {
          const sy = (Math.random() * displayHeight);
          const sh = Math.random() * 8 + 2;
          ctx.fillRect(0, sy, displayWidth, sh);
        }
      }

      // 7. Render Top HUD Bar inside canvas (Map Timer)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillRect(10, 10, 210, 36);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.strokeRect(10, 10, 210, 36);

      ctx.fillStyle = '#ffffff';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`MAP SHIFT: ${regenTimerSeconds}s`, 20, 32);

      // Countdown Bar
      const barWidth = 90;
      const barFill = (regenTimerSeconds / 30) * barWidth;
      ctx.fillStyle = '#334155';
      ctx.fillRect(115, 20, barWidth, 12);
      ctx.fillStyle = regenTimerSeconds < 6 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(115, 20, barFill, 12);
      ctx.restore();

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [cameraOffset, mapSize, nearbyHotSpot, playerPos, regenTimerSeconds, role, theme, gmEvents, tileMap, canvasRef, containerRef]);

  return (
    <div
      ref={containerRef}
      className="room-canvas-container"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#000',
        borderRadius: '12px'
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%'
        }}
      />
      {/* Expose touch helpers on container element if needed */}
      <div
        style={{ display: 'none' }}
        data-set-touch={setTouchDirection}
        data-trigger-action={triggerTouchAction}
        data-force-regen={forceRegenMap}
      />
    </div>
  );
}
