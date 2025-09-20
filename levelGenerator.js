/**
 * 关卡生成器 - 基于指定规则生成黄金挖矿游戏关卡
 */
class LevelGenerator {
    constructor() {
        this.canvas = { w: 768, h: 1024 };
        this.hookStart = { x: 384, y: 120 };
    }

    /**
     * 生成关卡数据
     * @param {Object} playerData - 玩家数据
     * @param {number} playerData.avg_clear - 平均通关时间
     * @param {number} playerData.current_level - 当前关卡
     * @param {number} playerData.difficulty - 难度等级 (1-10)
     * @returns {Object} 关卡JSON5对象
     */
    generateLevel(playerData = {}) {
        const {
            avg_clear = 45,
            current_level = 1,
            difficulty = Math.min(10, Math.floor(current_level / 2) + 1)
        } = playerData;

        // 计算基础参数
        const goalUsd = this.calculateGoal(difficulty);
        const maxTime = 55 + difficulty * 5;

        // 生成矿物
        const minerals = this.generateMinerals(difficulty, avg_clear);

        // 生成事件
        const events = this.generateEvents(difficulty);

        // 构建关卡对象
        const level = {
            canvas: this.canvas,
            hook_start: this.hookStart,
            goal_usd: goalUsd,
            max_time: maxTime,
            minerals: minerals,
            events: events.length > 0 ? events : undefined
        };

        return level;
    }

    /**
     * 计算目标金额
     */
    calculateGoal(difficulty) {
        const base = 700;
        const range = 500;
        const difficultyBonus = difficulty * 50;
        return base + Math.floor(Math.random() * range) + difficultyBonus;
    }

    /**
     * 生成矿物数组
     */
    generateMinerals(difficulty, avgClear) {
        const minerals = [];
        const mineralCount = 8 + Math.floor(Math.random() * 8); // 8-15个矿物

        // 矿物类型分布（基于难度调整）
        const typeDistribution = this.getMineralDistribution(difficulty);

        for (let i = 0; i < mineralCount; i++) {
            const type = this.selectMineralType(typeDistribution);
            const mineral = this.createMineralData(type, difficulty);

            // 确保位置不重叠
            let attempts = 0;
            do {
                mineral.x = this.getRandomX();
                mineral.y = this.getRandomY();
                attempts++;
            } while (this.checkOverlap(mineral, minerals) && attempts < 50);

            // 添加移动模式（某些矿物）
            if (Math.random() < 0.2 && (type === 'diamond' || type === 'mystery')) {
                mineral.move = this.generateMovementPattern();
            }

            minerals.push(mineral);
        }

        return minerals;
    }

    /**
     * 获取矿物类型分布
     */
    getMineralDistribution(difficulty) {
        // 基础分布
        let distribution = {
            gold: 0.4,
            diamond: 0.15,
            stone: 0.25,
            bomb: 0.1,
            mystery: 0.1
        };

        // 根据难度调整
        if (difficulty <= 3) {
            distribution.bomb = 0.05;
            distribution.gold = 0.45;
        } else if (difficulty >= 7) {
            distribution.bomb = 0.15;
            distribution.mystery = 0.15;
            distribution.stone = 0.15;
        }

        return distribution;
    }

    /**
     * 根据分布选择矿物类型
     */
    selectMineralType(distribution) {
        const rand = Math.random();
        let cumulative = 0;

        for (const [type, probability] of Object.entries(distribution)) {
            cumulative += probability;
            if (rand <= cumulative) {
                return type;
            }
        }

        return 'gold'; // 默认返回金子
    }

    /**
     * 创建矿物数据
     */
    createMineralData(type, difficulty) {
        const mineral = {
            type: type,
            x: 0,
            y: 0,
            value: 0,
            weight: 0,
            size: 0
        };

        switch (type) {
            case 'gold':
                mineral.value = 50 + Math.floor(Math.random() * 71); // 50-120
                mineral.weight = 3 + Math.random() * 3; // 3-6
                mineral.size = 15 + Math.random() * 30; // 15-45
                break;

            case 'diamond':
                mineral.value = 200 + Math.floor(Math.random() * 101); // 200-300
                mineral.weight = 1 + Math.random(); // 1-2
                mineral.size = 15 + Math.random() * 20; // 15-35
                break;

            case 'stone':
                mineral.value = 10 + Math.floor(Math.random() * 11); // 10-20
                mineral.weight = 8 + Math.random() * 4; // 8-12
                mineral.size = 20 + Math.random() * 25; // 20-45
                break;

            case 'bomb':
                mineral.value = -100;
                mineral.weight = 5;
                mineral.size = 25 + Math.random() * 10; // 25-35
                break;

            case 'mystery':
                mineral.value = Math.floor(Math.random() * 501); // 0-500
                mineral.weight = 2;
                mineral.size = 20 + Math.random() * 25; // 20-45
                break;
        }

        return mineral;
    }

    /**
     * 生成随机X坐标
     */
    getRandomX() {
        return 60 + Math.random() * 648; // [60, 708]
    }

    /**
     * 生成随机Y坐标
     */
    getRandomY() {
        return 300 + Math.random() * 650; // [300, 950]
    }

    /**
     * 检查矿物重叠
     */
    checkOverlap(newMineral, existingMinerals) {
        for (const mineral of existingMinerals) {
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

    /**
     * 生成移动模式
     */
    generateMovementPattern() {
        return {
            pattern: "sin",
            amp: 20 + Math.random() * 30, // 振幅 20-50
            min: 0.5 + Math.random() * 0.5, // 最小速度 0.5-1.0
            max: 1.5 + Math.random() * 1.0  // 最大速度 1.5-2.5
        };
    }

    /**
     * 生成事件
     */
    generateEvents(difficulty) {
        const events = [];

        // 黑暗事件 (30%概率)
        if (Math.random() < 0.3) {
            events.push({
                t: "dark",
                r: 60 + Math.random() * 120 // 半径 60-180
            });
        }

        // 鹦鹉事件 (20%概率，高难度)
        if (difficulty >= 5 && Math.random() < 0.2) {
            events.push({
                t: "parrot",
                joke: Math.random() < 0.5 // 50%概率是玩笑
            });
        }

        return events;
    }

    /**
     * 生成下一关卡 - 主要接口
     */
    generateNextStage(playerData) {
        return this.generateLevel(playerData);
    }

    /**
     * 验证关卡数据
     */
    validateLevel(levelData) {
        const required = ['canvas', 'hook_start', 'goal_usd', 'max_time', 'minerals'];

        for (const field of required) {
            if (!(field in levelData)) {
                throw new Error(`Missing required field: ${field}`);
            }
        }

        // 验证画布尺寸
        if (levelData.canvas.w !== 768 || levelData.canvas.h !== 1024) {
            throw new Error('Invalid canvas dimensions');
        }

        // 验证钩子起始位置
        if (levelData.hook_start.x !== 384 || levelData.hook_start.y !== 120) {
            throw new Error('Invalid hook start position');
        }

        // 验证目标金额范围
        if (levelData.goal_usd < 700 || levelData.goal_usd > 2000) {
            console.warn('Goal USD outside recommended range (700-2000)');
        }

        // 验证矿物
        for (const mineral of levelData.minerals) {
            this.validateMineral(mineral);
        }

        return true;
    }

    /**
     * 验证单个矿物
     */
    validateMineral(mineral) {
        const required = ['type', 'x', 'y', 'value', 'weight', 'size'];

        for (const field of required) {
            if (!(field in mineral)) {
                throw new Error(`Mineral missing required field: ${field}`);
            }
        }

        // 验证类型
        const validTypes = ['gold', 'diamond', 'stone', 'bomb', 'mystery'];
        if (!validTypes.includes(mineral.type)) {
            throw new Error(`Invalid mineral type: ${mineral.type}`);
        }

        // 验证位置
        if (mineral.x < 60 || mineral.x > 708) {
            throw new Error(`Mineral x position out of bounds: ${mineral.x}`);
        }
        if (mineral.y < 300 || mineral.y > 950) {
            throw new Error(`Mineral y position out of bounds: ${mineral.y}`);
        }

        // 验证尺寸
        if (mineral.size < 15 || mineral.size > 45) {
            console.warn(`Mineral size outside recommended range: ${mineral.size}`);
        }

        return true;
    }

    /**
     * 导出关卡为JSON5字符串
     */
    exportLevel(levelData) {
        try {
            return JSON.stringify(levelData, null, 2);
        } catch (error) {
            console.error('Failed to export level:', error);
            return null;
        }
    }

    /**
     * 从JSON5字符串导入关卡
     */
    importLevel(jsonString) {
        try {
            const levelData = JSON.parse(jsonString);
            this.validateLevel(levelData);
            return levelData;
        } catch (error) {
            console.error('Failed to import level:', error);
            return null;
        }
    }
}

// 创建全局关卡生成器实例
const levelGenerator = new LevelGenerator();

/**
 * 便捷函数：生成指定难度的关卡
 */
function generateLevelForDifficulty(difficulty = 1) {
    const playerData = {
        avg_clear: 45,
        current_level: difficulty,
        difficulty: difficulty
    };

    return levelGenerator.generateNextStage(playerData);
}

/**
 * 便捷函数：生成关卡并返回JSON字符串
 */
function generateLevelJSON(difficulty = 1) {
    const level = generateLevelForDifficulty(difficulty);
    return levelGenerator.exportLevel(level);
}

/**
 * 演示函数：生成并打印关卡
 */
function demonstrateLevel() {
    console.log('生成关卡演示:');

    for (let i = 1; i <= 3; i++) {
        console.log(`\n=== 关卡 ${i} ===`);
        const level = generateLevelForDifficulty(i);
        console.log(JSON.stringify(level, null, 2));
    }
}

// 如果在浏览器环境中，添加到window对象
if (typeof window !== 'undefined') {
    window.LevelGenerator = LevelGenerator;
    window.levelGenerator = levelGenerator;
    window.generateLevelForDifficulty = generateLevelForDifficulty;
    window.generateLevelJSON = generateLevelJSON;
    window.demonstrateLevel = demonstrateLevel;
}

// 如果在Node.js环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        LevelGenerator,
        levelGenerator,
        generateLevelForDifficulty,
        generateLevelJSON,
        demonstrateLevel
    };
}