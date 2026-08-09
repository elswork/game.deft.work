import React, { useState, useRef, useCallback } from 'react';

export function TouchControls({
  onDirectionChange = () => {},
  onActionPress = () => {}
}) {
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isPressed, setIsPressed] = useState(false);
  const padRef = useRef(null);
  const activeTouchId = useRef(null);

  const updateStickPosition = useCallback((touch) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const maxRadius = 45;

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    const vector = { x: dx / maxRadius, y: dy / maxRadius };
    setKnobPos({ x: dx, y: dy });
    onDirectionChange(vector);
    window.dispatchEvent(new CustomEvent('touch-direction', { detail: vector }));
  }, [onDirectionChange]);

  const handleTouchStart = useCallback((e) => {
    e.preventDefault();
    if (!padRef.current) return;
    const touch = e.changedTouches[0];
    activeTouchId.current = touch.identifier;

    updateStickPosition(touch);
    setIsPressed(true);
  }, [updateStickPosition]);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault();
    if (activeTouchId.current === null) return;
    const touch = Array.from(e.touches).find(t => t.identifier === activeTouchId.current);
    if (touch) {
      updateStickPosition(touch);
    }
  }, [updateStickPosition]);

  const handleTouchEnd = useCallback((e) => {
    e.preventDefault();
    const touch = Array.from(e.changedTouches).find(t => t.identifier === activeTouchId.current);
    if (touch || e.touches.length === 0) {
      activeTouchId.current = null;
      setKnobPos({ x: 0, y: 0 });
      setIsPressed(false);
      onDirectionChange({ x: 0, y: 0 });
      window.dispatchEvent(new CustomEvent('touch-direction', { detail: { x: 0, y: 0 } }));
    }
  }, [onDirectionChange]);

  const handleActionTouchStart = useCallback((e) => {
    e.preventDefault();
    if (navigator.vibrate) {
      try { navigator.vibrate(30); } catch (err) { void err; }
    }
    onActionPress();
  }, [onActionPress]);

  const handleActionClick = useCallback(() => {
    if (navigator.vibrate) {
      try { navigator.vibrate(30); } catch (err) { void err; }
    }
    onActionPress();
  }, [onActionPress]);

  return (
    <div className="touch-controls-overlay" style={styles.overlay}>
      {/* Virtual D-Pad */}
      <div
        ref={padRef}
        className="v-dpad-container"
        style={{
          ...styles.dpadBase,
          ...(isPressed ? styles.dpadActive : {})
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          className="v-dpad-knob"
          style={{
            ...styles.dpadKnob,
            transform: `translate(${knobPos.x}px, ${knobPos.y}px)`
          }}
        />
      </div>

      {/* Action Button */}
      <button
        className="v-action-btn"
        style={styles.actionBtn}
        onClick={handleActionClick}
        onTouchStart={handleActionTouchStart}
        aria-label="Interact Action"
      >
        <span style={styles.actionText}>ACTION</span>
        <span style={styles.actionSub}>[E]</span>
      </button>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '180px',
    pointerEvents: 'none',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: '20px 30px',
    zIndex: 100
  },
  dpadBase: {
    width: '130px',
    height: '130px',
    borderRadius: '50%',
    background: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(8px)',
    border: '2px solid rgba(56, 189, 248, 0.4)',
    boxShadow: '0 0 15px rgba(0, 0, 0, 0.5), inset 0 0 10px rgba(56, 189, 248, 0.2)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'auto',
    touchAction: 'none',
    userSelect: 'none'
  },
  dpadActive: {
    borderColor: '#38bdf8',
    boxShadow: '0 0 20px rgba(56, 189, 248, 0.6)'
  },
  dpadKnob: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, #38bdf8 0%, #0284c7 100%)',
    boxShadow: '0 0 10px #38bdf8',
    pointerEvents: 'none',
    transition: 'transform 0.05s linear'
  },
  actionBtn: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'rgba(15, 23, 42, 0.75)',
    backdropFilter: 'blur(8px)',
    border: '2px solid #00ff80',
    color: '#00ff80',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    cursor: 'pointer',
    pointerEvents: 'auto',
    touchAction: 'manipulation',
    boxShadow: '0 0 15px rgba(0, 255, 128, 0.3)',
    userSelect: 'none',
    fontFamily: 'inherit'
  },
  actionText: {
    fontSize: '11px',
    fontWeight: 'bold',
    letterSpacing: '1px'
  },
  actionSub: {
    fontSize: '10px',
    opacity: 0.8
  }
};
