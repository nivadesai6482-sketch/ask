import React, { useState, useEffect, useRef } from 'react';

// Cute, emotional, and sweet emojis lists
const ESCAPE_EMOJIS = ['😢', '😭', '💔', '😱', '😿', '🤕', '🙄', '☹️', '😩', '🥺', '💨'];
const LOVE_EMOJIS = ['🥰', '😍', '😘', '❤️', '💖', '🫶', '🧸', '🐣'];

export default function App() {
  const [activeCard, setActiveCard] = useState('question');
  const [emoji, setEmoji] = useState('🥺');
  const [noBtnStyle, setNoBtnStyle] = useState({});
  const [isEscaped, setIsEscaped] = useState(false);

  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const audioCtxRef = useRef(null);
  const btnNoRef = useRef(null);
  const particlesRef = useRef([]);

  // Initialize Web Audio Context on gesture
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  // Sound synthesis: bubble pop
  const playPopSound = () => {
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.15);

    gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  };

  // Sound synthesis: chime arpeggio
  const playChimeSound = () => {
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (C Major Chord)
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.08);

      gainNode.gain.setValueAtTime(0, ctx.currentTime + index * 0.08);
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + index * 0.08 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.08 + 0.4);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime + index * 0.08);
      osc.stop(ctx.currentTime + index * 0.08 + 0.45);
    });
  };

  // Evasion physics for the 'No' button - strictly constrained to the card frame
  const triggerEscape = (clientX, clientY) => {
    initAudio();
    const btn = btnNoRef.current;
    const card = cardRef.current;
    if (!btn || !card) return;

    const btnRect = btn.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    
    // Determine dimensions for positioning
    const btnWidth = btnRect.width || 80;
    const btnHeight = btnRect.height || 40;

    // Calculate mouse position relative to the card container
    const mouseXInCard = clientX - cardRect.left;
    const mouseYInCard = clientY - cardRect.top;

    // Convert starting position to card-relative absolute coordinates
    let currentLeft, currentTop;
    if (isEscaped && noBtnStyle.left !== undefined) {
      currentLeft = parseFloat(noBtnStyle.left);
      currentTop = parseFloat(noBtnStyle.top);
    } else {
      currentLeft = btnRect.left - cardRect.left;
      currentTop = btnRect.top - cardRect.top;
    }

    const btnCenterX = currentLeft + btnWidth / 2;
    const btnCenterY = currentTop + btnHeight / 2;

    let dx = btnCenterX - mouseXInCard;
    let dy = btnCenterY - mouseYInCard;
    let distance = Math.sqrt(dx * dx + dy * dy);

    if (distance === 0) {
      dx = 1;
      dy = 1;
      distance = 1.4;
    }

    const pushFactor = 150; // run away distance inside the card
    let targetX = currentLeft + (dx / distance) * pushFactor;
    let targetY = currentTop + (dy / distance) * pushFactor;

    // Bounding constraints inside the card frame
    const margin = 20;
    const maxW = cardRect.width - btnWidth - margin;
    const maxH = cardRect.height - btnHeight - margin;

    // Teleport randomly if escaping pushes us outside card bounds
    if (targetX < margin || targetX > maxW || targetY < margin || targetY > maxH) {
      targetX = Math.max(margin, Math.min(maxW, Math.random() * maxW));
      targetY = Math.max(margin, Math.min(maxH, Math.random() * maxH));
    }

    setNoBtnStyle({
      position: 'absolute',
      zIndex: 99,
      left: `${targetX}px`,
      top: `${targetY}px`,
      width: `${btnWidth}px`,
      height: `${btnHeight}px`,
    });

    setIsEscaped(true);

    // Swap emoji
    const randomEmoji = ESCAPE_EMOJIS[Math.floor(Math.random() * ESCAPE_EMOJIS.length)];
    setEmoji(randomEmoji);

    // Play synthesized run away sound
    playPopSound();
  };

  // Particles Helpers
  const drawHeart = (ctx, x, y, size, angle, opacity, color) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-size / 2, -size / 2, -size, size / 3, 0, size);
    ctx.bezierCurveTo(size, size / 3, size / 2, -size / 2, 0, 0);
    ctx.closePath();
    ctx.fillStyle = color || `rgba(255, 117, 151, ${opacity})`;
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(255, 117, 151, 0.2)';
    ctx.fill();
    ctx.restore();
  };

  const drawConfetti = (ctx, x, y, size, angle, color, type) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    if (type === 'rect') {
      ctx.fillRect(-size / 2, -size / 2, size, size * 0.6);
    } else if (type === 'circle') {
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(-size / 2, size / 2, 0, 0);
      ctx.quadraticCurveTo(size / 2, -size / 2, size, 0);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  };

  class Particle {
    constructor(x, y, type = 'heart') {
      this.x = x;
      this.y = y;
      this.type = type;
      this.size = type === 'heart' ? Math.random() * 12 + 6 : Math.random() * 8 + 4;
      
      if (type === 'heart') {
        this.vx = (Math.random() - 0.5) * 0.8;
        this.vy = -Math.random() * 1.5 - 0.5;
        this.opacity = Math.random() * 0.5 + 0.4;
        
        const hues = [340, 355, 10, 320]; // Cute pinks and soft corals
        const randomHue = hues[Math.floor(Math.random() * hues.length)];
        this.color = `hsla(${randomHue}, 95%, 75%, ${this.opacity})`;
        
        this.angle = (Math.random() - 0.5) * 0.2;
        this.spin = (Math.random() - 0.5) * 0.02;
        this.life = 1;
        this.decay = Math.random() * 0.003 + 0.002;
      } else if (type === 'confetti') {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 4;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 2;
        this.gravity = 0.18;
        this.friction = 0.98;
        this.angle = Math.random() * Math.PI;
        this.spin = (Math.random() - 0.5) * 0.2;
        
        // Cute pastel confetti: pink, coral, peach, sky blue, lavender, pastel yellow
        const hues = [340, 355, 15, 200, 260, 50];
        const randomHue = hues[Math.floor(Math.random() * hues.length)];
        this.color = `hsla(${randomHue}, 90%, 75%, 1)`;
        
        this.confettiType = ['rect', 'circle', 'ribbon'][Math.floor(Math.random() * 3)];
        this.life = 1.0;
        this.decay = Math.random() * 0.01 + 0.008;
      }
    }

    update() {
      if (this.type === 'heart') {
        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.spin;
        this.life -= this.decay;
      } else if (this.type === 'confetti') {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.spin;
        this.life -= this.decay;
      }
    }

    draw(ctx) {
      if (this.type === 'heart') {
        drawHeart(ctx, this.x, this.y, this.size, this.angle, this.life, this.color);
      } else if (this.type === 'confetti') {
        ctx.globalAlpha = this.life;
        drawConfetti(ctx, this.x, this.y, this.size, this.angle, this.color, this.confettiType);
        ctx.globalAlpha = 1.0;
      }
    }
  }

  // Trigger massive confetti explosion
  const explodeConfetti = () => {
    const particles = particlesRef.current;
    const x = window.innerWidth / 2;
    const y = window.innerHeight / 2 - 50;

    for (let i = 0; i < 180; i++) {
      particles.push(new Particle(x, y, 'confetti'));
    }
  };

  // Canvas and Mouse Listeners Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Mouse Move Evasion Check
    const handleMouseMove = (e) => {
      if (activeCard !== 'question') return;
      const btn = btnNoRef.current;
      const card = cardRef.current;
      if (!btn || !card) return;

      const btnRect = btn.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      
      let btnLeft = btnRect.left;
      let btnTop = btnRect.top;

      if (isEscaped && noBtnStyle.left !== undefined) {
        // Convert card-relative positions back to viewport coordinates for proximity check
        btnLeft = cardRect.left + parseFloat(noBtnStyle.left);
        btnTop = cardRect.top + parseFloat(noBtnStyle.top);
      }

      const btnCenterX = btnLeft + (btnRect.width || 80) / 2;
      const btnCenterY = btnTop + (btnRect.height || 40) / 2;

      const dx = e.clientX - btnCenterX;
      const dy = e.clientY - btnCenterY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Trigger runway at 90px proximity
      if (distance < 90) {
        triggerEscape(e.clientX, e.clientY);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Particle Animation Loop
    let animId;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = particlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        p.draw(ctx);
        if (p.life <= 0 || p.y < -50 || p.x < -50 || p.x > canvas.width + 50) {
          particles.splice(i, 1);
        }
      }
      animId = requestAnimationFrame(animate);
    };
    animate();

    // Ambient cute hearts generator
    const ambientInterval = setInterval(() => {
      const x = Math.random() * window.innerWidth;
      const y = window.innerHeight + 20;
      particlesRef.current.push(new Particle(x, y, 'heart'));
    }, 280);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
      clearInterval(ambientInterval);
    };
  }, [activeCard, isEscaped, noBtnStyle]);

  // Click Yes Handler
  const handleYes = () => {
    initAudio();
    playChimeSound();
    setActiveCard('success');
    setEmoji('🥰');
    setTimeout(() => {
      explodeConfetti();
    }, 100);
  };

  // Hover Yes Handler
  const handleYesHover = () => {
    const loveEmoji = LOVE_EMOJIS[Math.floor(Math.random() * LOVE_EMOJIS.length)];
    setEmoji(loveEmoji);
  };

  const handleYesLeave = () => {
    if (activeCard === 'question') {
      setEmoji('🥺');
    }
  };

  // Reset Handler
  const handleReset = () => {
    setActiveCard('question');
    setEmoji('🥺');
    setIsEscaped(false);
    setNoBtnStyle({});
    particlesRef.current = [];
  };

  return (
    <>
      {/* Floating Glowing Blobs in Background */}
      <div className="blob-container" aria-hidden="true">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      {/* Canvas for Particles */}
      <canvas ref={canvasRef} id="particle-canvas" aria-hidden="true" />

      <main className="app-container">
        {/* Question Card */}
        <section 
          ref={cardRef}
          className={`card ${activeCard === 'question' ? 'active' : ''}`} 
          id="question-card"
          style={{ position: 'relative' }}
        >
          <div className="emoji-wrapper" id="emoji-container" aria-live="polite">
            <span className="main-emoji" id="display-emoji">{emoji}</span>
          </div>
          
          <h1 className="question-text" id="main-question">Do you like me? 🥺</h1>
          
          <div className="button-group">
            <button 
              type="button" 
              className="btn btn-yes" 
              id="btn-yes"
              onMouseEnter={handleYesHover}
              onMouseLeave={handleYesLeave}
              onClick={handleYes}
            >
              Yes! <span className="btn-icon">💖</span>
            </button>
            <button 
              ref={btnNoRef}
              type="button" 
              className={`btn btn-no ${isEscaped ? 'escaped' : ''}`} 
              id="btn-no"
              style={noBtnStyle}
              onPointerEnter={(e) => triggerEscape(e.clientX, e.clientY)}
              onClick={(e) => {
                e.preventDefault();
                triggerEscape(e.clientX, e.clientY);
              }}
            >
              No <span className="btn-icon">😢</span>
            </button>
          </div>
        </section>

        {/* Success Card */}
        <section className={`card success-card ${activeCard === 'success' ? 'active' : ''}`} id="success-card">
          <div className="emoji-wrapper success-emoji-wrapper">
            <span className="main-emoji success-emoji animate-bounce">🥰</span>
          </div>
          
          <h2 className="success-title">Yayy! I like you too! 💖</h2>
          <p className="success-subtitle">You just made my day so much brighter! ✨</p>
          
          <button type="button" className="btn btn-reset" id="btn-reset" onClick={handleReset}>
            Ask Again 🔄
          </button>
        </section>
      </main>
    </>
  );
}
