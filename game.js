(() => {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');

    const W = canvas.width;
    const H = canvas.height;

    const PADDLE_W = 12;
    const PADDLE_H = 90;
    const PADDLE_SPEED = 7;
    const BALL_SIZE = 12;
    const INITIAL_BALL_SPEED = 5;
    const MAX_BALL_SPEED = 14;
    const WIN_SCORE = 11;

    const state = {
        running: false,
        mode: 'cpu', // 'cpu' or '2p'
        winner: null,
        left: { x: 20, y: H / 2 - PADDLE_H / 2, score: 0 },
        right: { x: W - 20 - PADDLE_W, y: H / 2 - PADDLE_H / 2, score: 0 },
        ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, speed: INITIAL_BALL_SPEED },
        keys: {},
    };

    function resetBall(direction = (Math.random() < 0.5 ? -1 : 1)) {
        state.ball.x = W / 2;
        state.ball.y = H / 2;
        state.ball.speed = INITIAL_BALL_SPEED;
        const angle = (Math.random() * 0.5 - 0.25) * Math.PI; // -45° to 45°
        state.ball.vx = Math.cos(angle) * state.ball.speed * direction;
        state.ball.vy = Math.sin(angle) * state.ball.speed;
    }

    function resetGame() {
        state.left.score = 0;
        state.right.score = 0;
        state.left.y = H / 2 - PADDLE_H / 2;
        state.right.y = H / 2 - PADDLE_H / 2;
        state.winner = null;
        state.running = false;
        resetBall();
    }

    function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function updatePaddles() {
        // Left paddle
        if (state.keys['w'] || state.keys['W']) state.left.y -= PADDLE_SPEED;
        if (state.keys['s'] || state.keys['S']) state.left.y += PADDLE_SPEED;

        // Right paddle
        if (state.mode === '2p') {
            if (state.keys['ArrowUp']) state.right.y -= PADDLE_SPEED;
            if (state.keys['ArrowDown']) state.right.y += PADDLE_SPEED;
        } else {
            // Simple CPU: move toward ball with a small deadzone and a speed cap
            const target = state.ball.y - PADDLE_H / 2;
            const diff = target - state.right.y;
            const maxStep = PADDLE_SPEED * 0.85;
            if (Math.abs(diff) > 6) {
                state.right.y += clamp(diff, -maxStep, maxStep);
            }
        }

        state.left.y = clamp(state.left.y, 0, H - PADDLE_H);
        state.right.y = clamp(state.right.y, 0, H - PADDLE_H);
    }

    function collide(paddle, isLeft) {
        const px = paddle.x;
        const py = paddle.y;
        const b = state.ball;
        const bx = b.x;
        const by = b.y;

        if (
            bx < px + PADDLE_W &&
            bx + BALL_SIZE > px &&
            by < py + PADDLE_H &&
            by + BALL_SIZE > py
        ) {
            // Reflect
            const hitPos = (by + BALL_SIZE / 2 - (py + PADDLE_H / 2)) / (PADDLE_H / 2);
            const angle = hitPos * (Math.PI / 3); // up to 60°
            b.speed = Math.min(b.speed * 1.05, MAX_BALL_SPEED);
            const dir = isLeft ? 1 : -1;
            b.vx = Math.cos(angle) * b.speed * dir;
            b.vy = Math.sin(angle) * b.speed;

            // Nudge ball out to avoid sticking
            b.x = isLeft ? px + PADDLE_W + 0.1 : px - BALL_SIZE - 0.1;
        }
    }

    function updateBall() {
        const b = state.ball;
        b.x += b.vx;
        b.y += b.vy;

        // Top/bottom walls
        if (b.y <= 0) {
            b.y = 0;
            b.vy = -b.vy;
        } else if (b.y + BALL_SIZE >= H) {
            b.y = H - BALL_SIZE;
            b.vy = -b.vy;
        }

        collide(state.left, true);
        collide(state.right, false);

        // Scoring
        if (b.x + BALL_SIZE < 0) {
            state.right.score += 1;
            afterScore(1);
        } else if (b.x > W) {
            state.left.score += 1;
            afterScore(-1);
        }
    }

    function afterScore(direction) {
        if (state.left.score >= WIN_SCORE) {
            state.winner = state.mode === '2p' ? 'Player 1 Wins!' : 'You Win!';
            state.running = false;
        } else if (state.right.score >= WIN_SCORE) {
            state.winner = state.mode === '2p' ? 'Player 2 Wins!' : 'CPU Wins!';
            state.running = false;
        }
        resetBall(direction);
    }

    function drawNet() {
        ctx.fillStyle = '#333';
        const segH = 14;
        for (let y = 6; y < H; y += segH * 1.6) {
            ctx.fillRect(W / 2 - 2, y, 4, segH);
        }
    }

    function draw() {
        // Background
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);

        drawNet();

        // Paddles
        ctx.fillStyle = '#eee';
        ctx.fillRect(state.left.x, state.left.y, PADDLE_W, PADDLE_H);
        ctx.fillRect(state.right.x, state.right.y, PADDLE_W, PADDLE_H);

        // Ball
        ctx.fillStyle = '#4ef08a';
        ctx.fillRect(state.ball.x, state.ball.y, BALL_SIZE, BALL_SIZE);

        // Scores
        ctx.fillStyle = '#fff';
        ctx.font = '48px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.left.score, W / 2 - 80, 60);
        ctx.fillText(state.right.score, W / 2 + 80, 60);

        // Mode label
        ctx.font = '14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(state.mode === 'cpu' ? '1P vs CPU' : '2 Players', W / 2, H - 14);

        // Overlay messages
        if (state.winner) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(0, H / 2 - 60, W, 120);
            ctx.fillStyle = '#fff';
            ctx.font = '36px "Segoe UI", Arial, sans-serif';
            ctx.fillText(state.winner, W / 2, H / 2 - 5);
            ctx.font = '16px "Segoe UI", Arial, sans-serif';
            ctx.fillText('Press R to play again', W / 2, H / 2 + 30);
        } else if (!state.running) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, H / 2 - 40, W, 80);
            ctx.fillStyle = '#fff';
            ctx.font = '22px "Segoe UI", Arial, sans-serif';
            ctx.fillText('Press SPACE to start', W / 2, H / 2 + 6);
        }
    }

    function loop() {
        if (state.running && !state.winner) {
            updatePaddles();
            updateBall();
        }
        draw();
        requestAnimationFrame(loop);
    }

    window.addEventListener('keydown', (e) => {
        state.keys[e.key] = true;

        if (e.key === ' ') {
            e.preventDefault();
            if (!state.winner) state.running = !state.running;
        } else if (e.key === 'r' || e.key === 'R') {
            resetGame();
        } else if (e.key === '1') {
            state.mode = 'cpu';
            resetGame();
        } else if (e.key === '2') {
            state.mode = '2p';
            resetGame();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
        }
    });

    window.addEventListener('keyup', (e) => {
        state.keys[e.key] = false;
    });

    resetGame();
    loop();
})();
