class GoldMinerGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // 游戏状态
        this.gameState = 'start'; // start, playing, paused, gameOver
        this.level = 1;
        this.score = 0;
        this.timeLeft = 60;
        this.goal = 800;

        // 钩子相关
        this.hook = {
            x: 384,
            y: 120,
            angle: 0,
            length: 40,
            isExtending: false,
            isRetracting: false,
            speed: 3,
            maxLength: 600,
            targetMineral: null
        };

        // 矿物数组
        this.minerals = [];

        // 事件数组
        this.events = [];
        this.eventTimers = [];

        // 游戏计时器
        this.gameTimer = null;
        this.hookSwingTimer = null;

        // 绑定事件
        this.bindEvents();

        // 初始化游戏
        this.initGame();
    }

    bindEvents() {
        // 鼠标点击控制钩子
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState === 'playing' && !this.hook.isExtending && !this.hook.isRetracting) {
                this.extendHook();
            }
        });

        // 触摸事件支持移动端
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.hook.isExtending && !this.hook.isRetracting) {
                this.extendHook();
            }
        });

        // 键盘控制（空格键）
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.gameState === 'playing' && !this.hook.isExtending && !this.hook.isRetracting) {
                    this.extendHook();
                }
            }
        });
    }

    initGame() {
        this.generateLevel(this.level);
        this.updateUI();
        this.startHookSwing();
    }

    generateLevel(level) {
        // 使用关卡生成器生成关卡数据
        if (typeof levelGenerator !== 'undefined') {
            const playerData = {
                avg_clear: 45,
                current_level: level,
                difficulty: Math.min(10, Math.floor(level / 2) + 1)
            };

            try {
                const levelData = levelGenerator.generateNextStage(playerData);

                // 应用生成的关卡数据
                this.goal = levelData.goal_usd;
                this.timeLeft = levelData.max_time;
                this.minerals = [];

                // 转换矿物数据格式
                levelData.minerals.forEach(mineralData => {
                    const mineral = this.createMineralFromData(mineralData);
                    this.minerals.push(mineral);
                });

                // 应用事件
                if (levelData.events) {
                    this.events = levelData.events;
                    this.processEvents();
                }

                return;
            } catch (error) {
                console.warn('关卡生成器失败，使用默认生成方式:', error);
            }
        }

        // 默认关卡生成逻辑（备用）
        this.minerals = [];
        this.events = [];

        const difficulty = level;
        this.goal = 700 + Math.floor(Math.random() * 500) + difficulty * 50;
        this.timeLeft = 55 + difficulty * 5;

        const mineralCount = 8 + Math.floor(Math.random() * 6);

        for (let i = 0; i < mineralCount; i++) {
            const type = this.getRandomMineralType(difficulty);
            const mineral = this.createMineral(type);

            let attempts = 0;
            do {
                mineral.x = 60 + Math.random() * 648;
                mineral.y = 300 + Math.random() * 650;
                attempts++;
            } while (this.checkMineralOverlap(mineral) && attempts < 20);

            this.minerals.push(mineral);
        }

        if (Math.random() < 0.3) {
            this.events.push({
                type: 'dark',
                trigger: 30 + Math.random() * 30,
                duration: 5
            });
        }
    }

    createMineralFromData(mineralData) {
        const mineral = {
            type: mineralData.type,
            x: mineralData.x,
            y: mineralData.y,
            size: mineralData.size,
            value: mineralData.value,
            weight: mineralData.weight,
            captured: false
        };

        // 设置颜色
        switch (mineral.type) {
            case 'gold':
                mineral.color = '#FFD700';
                break;
            case 'diamond':
                mineral.color = '#B9F2FF';
                break;
            case 'stone':
                mineral.color = '#808080';
                break;
            case 'bomb':
                mineral.color = '#FF0000';
                break;
            case 'mystery':
                mineral.color = '#9370DB';
                break;
        }

        return mineral;
    }

    processEvents() {
        // 处理特殊事件
        this.events.forEach(event => {
            if (event.t === 'dark') {
                // 黑暗事件处理
                setTimeout(() => {
                    this.triggerDarkEvent(event.r || 120);
                }, (event.trigger || 30) * 1000);
            } else if (event.t === 'parrot') {
                // 鹦鹉事件处理
                setTimeout(() => {
                    this.triggerParrotEvent(event.joke);
                }, (event.trigger || 40) * 1000);
            }
        });
    }

    triggerDarkEvent(radius) {
        // 创建黑暗遮罩效果
        const darkOverlay = document.createElement('div');
        darkOverlay.style.position = 'absolute';
        darkOverlay.style.top = '0';
        darkOverlay.style.left = '0';
        darkOverlay.style.width = '100%';
        darkOverlay.style.height = '100%';
        darkOverlay.style.background = 'radial-gradient(circle, transparent ' + radius + 'px, rgba(0,0,0,0.8) ' + (radius + 50) + 'px)';
        darkOverlay.style.pointerEvents = 'none';
        darkOverlay.style.zIndex = '50';

        this.canvas.parentElement.appendChild(darkOverlay);

        // 5秒后移除效果
        setTimeout(() => {
            if (darkOverlay.parentElement) {
                darkOverlay.parentElement.removeChild(darkOverlay);
            }
        }, 5000);
    }

    triggerParrotEvent(isJoke) {
        // 显示鹦鹉提示
        const message = isJoke ?
            '🦜 鹦鹉: 哈哈，被我骗了吧！' :
            '🦜 鹦鹉: 小心前方有炸弹！';

        const parrotDiv = document.createElement('div');
        parrotDiv.style.position = 'absolute';
        parrotDiv.style.top = '50%';
        parrotDiv.style.left = '50%';
        parrotDiv.style.transform = 'translate(-50%, -50%)';
        parrotDiv.style.background = 'rgba(0,0,0,0.8)';
        parrotDiv.style.color = '#fff';
        parrotDiv.style.padding = '15px';
        parrotDiv.style.borderRadius = '10px';
        parrotDiv.style.zIndex = '60';
        parrotDiv.style.fontSize = '16px';
        parrotDiv.textContent = message;

        this.canvas.parentElement.appendChild(parrotDiv);

        setTimeout(() => {
            if (parrotDiv.parentElement) {
                parrotDiv.parentElement.removeChild(parrotDiv);
            }
        }, 3000);
    }

    getRandomMineralType(difficulty) {
        const rand = Math.random();

        if (rand < 0.4) return 'gold';
        if (rand < 0.55) return 'diamond';
        if (rand < 0.75) return 'stone';
        if (rand < 0.9) return 'mystery';
        return 'bomb';
    }

    createMineral(type) {
        const mineral = {
            type: type,
            x: 0,
            y: 0,
            size: 0,
            value: 0,
            weight: 0,
            color: '#fff',
            captured: false
        };

        switch (type) {
            case 'gold':
                mineral.value = 50 + Math.floor(Math.random() * 71);
                mineral.weight = 3 + Math.random() * 3;
                mineral.size = 20 + Math.random() * 15;
                mineral.color = '#FFD700';
                break;
            case 'diamond':
                mineral.value = 200 + Math.floor(Math.random() * 101);
                mineral.weight = 1 + Math.random();
                mineral.size = 15 + Math.random() * 10;
                mineral.color = '#B9F2FF';
                break;
            case 'stone':
                mineral.value = 10 + Math.floor(Math.random() * 11);
                mineral.weight = 8 + Math.random() * 4;
                mineral.size = 25 + Math.random() * 20;
                mineral.color = '#808080';
                break;
            case 'bomb':
                mineral.value = -100;
                mineral.weight = 5;
                mineral.size = 30;
                mineral.color = '#FF0000';
                break;
            case 'mystery':
                mineral.value = Math.floor(Math.random() * 501);
                mineral.weight = 2;
                mineral.size = 25 + Math.random() * 15;
                mineral.color = '#9370DB';
                break;
        }

        return mineral;
    }

    checkMineralOverlap(newMineral) {
        for (let mineral of this.minerals) {
            const dx = newMineral.x - mineral.x;
            const dy = newMineral.y - mineral.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const minDistance = newMineral.size + mineral.size + 10;

            if (distance < minDistance) {
                return true;
            }
        }
        return false;
    }

    startHookSwing() {
        let direction = 1;
        this.hookSwingTimer = setInterval(() => {
            if (!this.hook.isExtending && !this.hook.isRetracting) {
                this.hook.angle += 0.02 * direction;
                if (this.hook.angle > Math.PI / 4) {
                    this.hook.angle = Math.PI / 4;
                    direction = -1;
                }
                if (this.hook.angle < -Math.PI / 4) {
                    this.hook.angle = -Math.PI / 4;
                    direction = 1;
                }
            }
        }, 16);
    }

    startGameTimer() {
        this.gameTimer = setInterval(() => {
            this.timeLeft--;
            this.updateUI();

            if (this.timeLeft <= 0) {
                this.endGame();
            }
        }, 1000);
    }

    extendHook() {
        this.hook.isExtending = true;
        this.hook.targetMineral = null;

        const extendInterval = setInterval(() => {
            this.hook.length += this.hook.speed;

            // 检查是否碰到矿物
            const hookTipX = this.hook.x + Math.sin(this.hook.angle) * this.hook.length;
            const hookTipY = this.hook.y + Math.cos(this.hook.angle) * this.hook.length;

            for (let mineral of this.minerals) {
                if (!mineral.captured) {
                    const dx = hookTipX - mineral.x;
                    const dy = hookTipY - mineral.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < mineral.size) {
                        this.hook.targetMineral = mineral;
                        mineral.captured = true;
                        this.retractHook();
                        clearInterval(extendInterval);
                        return;
                    }
                }
            }

            // 检查是否到达最大长度或画布底部
            if (this.hook.length >= this.hook.maxLength || hookTipY >= this.canvas.height - 10) {
                this.retractHook();
                clearInterval(extendInterval);
            }
        }, 16);
    }

    retractHook() {
        this.hook.isExtending = false;
        this.hook.isRetracting = true;

        const weight = this.hook.targetMineral ? this.hook.targetMineral.weight : 1;
        const retractSpeed = Math.max(1, this.hook.speed / weight);

        const retractInterval = setInterval(() => {
            this.hook.length -= retractSpeed;

            if (this.hook.length <= 40) {
                this.hook.length = 40;
                this.hook.isRetracting = false;

                // 处理捕获的矿物
                if (this.hook.targetMineral) {
                    this.collectMineral(this.hook.targetMineral);
                    this.hook.targetMineral = null;
                }

                clearInterval(retractInterval);
            }
        }, 16);
    }

    collectMineral(mineral) {
        this.score += mineral.value;

        // 特殊效果
        if (mineral.type === 'bomb') {
            this.showExplosion(mineral.x, mineral.y);
        }

        // 从数组中移除矿物
        const index = this.minerals.indexOf(mineral);
        if (index > -1) {
            this.minerals.splice(index, 1);
        }

        this.updateUI();

        // 检查是否达到目标
        if (this.score >= this.goal) {
            this.winLevel();
        }
    }

    showExplosion(x, y) {
        // 简单的爆炸效果
        this.ctx.save();
        this.ctx.fillStyle = '#FF4500';
        this.ctx.beginPath();
        this.ctx.arc(x, y, 50, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();

        setTimeout(() => {
            this.render();
        }, 200);
    }

    updateUI() {
        document.getElementById('scoreValue').textContent = `$${this.score}`;
        document.getElementById('timeValue').textContent = `${this.timeLeft}s`;
        document.getElementById('goalValue').textContent = `$${this.goal}`;
        document.getElementById('levelDisplay').textContent = `关卡 ${this.level}`;
    }

    render() {
        // 清空画布
        this.ctx.fillStyle = 'linear-gradient(to bottom, #87CEEB 0%, #87CEEB 12%, #8B4513 12%, #8B4513 100%)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制天空
        const gradient = this.ctx.createLinearGradient(0, 0, 0, 120);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#87CEEB');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, 120);

        // 绘制地面
        const groundGradient = this.ctx.createLinearGradient(0, 120, 0, this.canvas.height);
        groundGradient.addColorStop(0, '#8B4513');
        groundGradient.addColorStop(1, '#654321');
        this.ctx.fillStyle = groundGradient;
        this.ctx.fillRect(0, 120, this.canvas.width, this.canvas.height - 120);

        // 绘制钩子线
        this.ctx.strokeStyle = '#FFD700';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(this.hook.x, this.hook.y);
        const hookTipX = this.hook.x + Math.sin(this.hook.angle) * this.hook.length;
        const hookTipY = this.hook.y + Math.cos(this.hook.angle) * this.hook.length;
        this.ctx.lineTo(hookTipX, hookTipY);
        this.ctx.stroke();

        // 绘制钩子
        this.ctx.fillStyle = '#C0C0C0';
        this.ctx.strokeStyle = '#808080';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(hookTipX, hookTipY, 8, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();

        // 绘制矿物
        for (let mineral of this.minerals) {
            if (!mineral.captured) {
                this.renderMineral(mineral);
            } else if (this.hook.targetMineral === mineral) {
                // 绘制被钩住的矿物
                mineral.x = hookTipX;
                mineral.y = hookTipY + mineral.size;
                this.renderMineral(mineral);
            }
        }
    }

    renderMineral(mineral) {
        this.ctx.save();

        // 创建径向渐变
        const gradient = this.ctx.createRadialGradient(
            mineral.x, mineral.y, 0,
            mineral.x, mineral.y, mineral.size
        );

        switch (mineral.type) {
            case 'gold':
                gradient.addColorStop(0, '#FFD700');
                gradient.addColorStop(1, '#FFB347');
                break;
            case 'diamond':
                gradient.addColorStop(0, '#B9F2FF');
                gradient.addColorStop(1, '#87CEEB');
                break;
            case 'stone':
                gradient.addColorStop(0, '#A9A9A9');
                gradient.addColorStop(1, '#696969');
                break;
            case 'bomb':
                gradient.addColorStop(0, '#FF0000');
                gradient.addColorStop(1, '#8B0000');
                break;
            case 'mystery':
                gradient.addColorStop(0, '#9370DB');
                gradient.addColorStop(1, '#663399');
                break;
        }

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(mineral.x, mineral.y, mineral.size, 0, Math.PI * 2);
        this.ctx.fill();

        // 绘制边框
        this.ctx.strokeStyle = mineral.type === 'bomb' ? '#000' : '#333';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // 绘制价值文字
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`$${mineral.value}`, mineral.x, mineral.y + 4);

        this.ctx.restore();
    }

    gameLoop() {
        if (this.gameState === 'playing') {
            this.render();
        }
        requestAnimationFrame(() => this.gameLoop());
    }

    start() {
        this.gameState = 'playing';
        this.startGameTimer();
        this.gameLoop();
        document.getElementById('startScreen').style.display = 'none';
    }

    winLevel() {
        this.gameState = 'gameOver';
        clearInterval(this.gameTimer);
        clearInterval(this.hookSwingTimer);

        document.getElementById('gameOverTitle').textContent = '恭喜过关！';
        document.getElementById('gameOverScore').textContent = `最终得分: $${this.score}`;
        document.getElementById('gameOverGoal').textContent = `目标: $${this.goal}`;
        document.getElementById('gameOverScreen').style.display = 'flex';
    }

    endGame() {
        this.gameState = 'gameOver';
        clearInterval(this.gameTimer);
        clearInterval(this.hookSwingTimer);

        const success = this.score >= this.goal;
        document.getElementById('gameOverTitle').textContent = success ? '恭喜过关！' : '时间到！';
        document.getElementById('gameOverScore').textContent = `最终得分: $${this.score}`;
        document.getElementById('gameOverGoal').textContent = `目标: $${this.goal}`;
        document.getElementById('gameOverScreen').style.display = 'flex';
    }

    restart() {
        this.score = 0;
        this.timeLeft = 60;
        this.hook.length = 40;
        this.hook.isExtending = false;
        this.hook.isRetracting = false;
        this.hook.targetMineral = null;

        clearInterval(this.gameTimer);
        clearInterval(this.hookSwingTimer);

        this.initGame();
        this.start();

        document.getElementById('gameOverScreen').style.display = 'none';
    }

    nextLevel() {
        this.level++;
        this.score = 0;
        this.hook.length = 40;
        this.hook.isExtending = false;
        this.hook.isRetracting = false;
        this.hook.targetMineral = null;

        clearInterval(this.gameTimer);
        clearInterval(this.hookSwingTimer);

        this.initGame();
        this.start();

        document.getElementById('gameOverScreen').style.display = 'none';
    }
}

// 全局游戏实例
let game;

// 全局函数
function startGame() {
    game = new GoldMinerGame();
    game.start();
}

function restartGame() {
    if (game) {
        game.restart();
    }
}

function nextLevel() {
    if (game) {
        game.nextLevel();
    }
}

function showLevelGenerator() {
    // 打开关卡生成器测试页面
    window.open('test.html', '_blank');
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 预加载游戏，但不开始
    game = new GoldMinerGame();
});