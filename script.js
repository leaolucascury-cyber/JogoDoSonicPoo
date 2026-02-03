// Classe base para elementos do jogo
class GameElement {
    constructor(selector, game) {
        this.element = document.querySelector(selector);
        this.game = game;
    }

    getElement() {
        return this.element;
    }

    hide() {
        this.element.style.display = 'none';
    }

    show() {
        this.element.style.display = 'block';
    }
}

// Classe para elementos animados
class AnimatedElement extends GameElement {
    constructor(selector, game, spritePath) {
        super(selector, game);
        this.spritePath = spritePath;
        this.defaultSprite = spritePath;
    }

    setSprite(sprite) {
        if (this.element.tagName === 'IMG') {
            this.element.src = sprite;
        }
    }

    resetSprite() {
        this.setSprite(this.defaultSprite);
    }

    addAnimation(animationClass) {
        this.element.classList.add(animationClass);
    }

    removeAnimation(animationClass) {
        this.element.classList.remove(animationClass);
    }

    setAnimationSpeed(speed) {
        this.element.style.animationDuration = `${speed}s`;
    }
}

// Classe para personagens do jogo
class Character extends AnimatedElement {
    constructor(selector, game, spritePath, width) {
        super(selector, game, spritePath);
        this.width = width;
        this.isJumping = false;
    }

    jump() {
        if (this.isJumping) return false;
        
        this.isJumping = true;
        this.addAnimation('jump');
        this.setSprite(this.spritePath.replace('.gif', '-Jump.gif'));
        
        return true;
    }

    land() {
        this.isJumping = false;
        this.removeAnimation('jump');
        this.resetSprite();
    }

    getPosition() {
        return {
            left: this.element.offsetLeft,
            bottom: parseInt(getComputedStyle(this.element).bottom) || 0,
            width: this.element.offsetWidth
        };
    }
}

// Classe para obstáculos/inimigos
class Obstacle extends AnimatedElement {
    constructor(selector, game, spritePath, speed) {
        super(selector, game, spritePath);
        this.speed = speed;
        this.setAnimationSpeed(speed);
    }

    updateSpeed(newSpeed) {
        this.speed = newSpeed;
        this.setAnimationSpeed(newSpeed);
    }

    getCollisionRect() {
        const rect = this.element.getBoundingClientRect();
        return {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width
        };
    }
}

// Classe base para cenas do jogo
class GameScene {
    constructor(game) {
        this.game = game;
        this.elements = [];
    }

    addElement(element) {
        this.elements.push(element);
    }

    hide() {
        this.elements.forEach(element => element.hide());
    }

    show() {
        this.elements.forEach(element => element.show());
    }
}

// Classe principal do jogo
class Game {
    constructor() {
        this.active = false;
        this.score = 0;
        this.baseSpeed = 2;
        this.intervals = [];
        
        this.initElements();
        this.initScenes();
        this.bindEvents();
    }

    initElements() {
        // Criar elementos do jogo
        this.player = new Character('.sonic', this, 'arquivo/Sonic.gif', 200);
        this.enemy = new Obstacle('.eggman', this, 'arquivo/Eggman.gif', this.baseSpeed);
        this.background = new GameElement('.fundo', this);
        this.gameBox = new GameElement('.gameplay', this);
        this.scoreDisplay = new GameElement('#score', this);
        this.gameOverScreen = new GameElement('#gameOver', this);
        this.restartButton = new GameElement('#restart', this);
    }

    initScenes() {
        // Cena de gameplay
        this.gameplayScene = new GameScene(this);
        this.gameplayScene.addElement(this.player);
        this.gameplayScene.addElement(this.enemy);
        this.gameplayScene.addElement(this.background);
        this.gameplayScene.addElement(this.gameBox);
        this.gameplayScene.addElement(this.scoreDisplay);

        // Cena de game over
        this.gameOverScene = new GameScene(this);
        this.gameOverScene.addElement(this.gameOverScreen);
        this.gameOverScene.addElement(this.restartButton);
        this.gameOverScene.hide(); // Inicialmente oculta
    }

    bindEvents() {
        // Eventos de pulo
        const jumpHandler = (e) => {
            e.preventDefault();
            this.jump();
        };

        ['click', 'touchstart'].forEach(event => {
            document.addEventListener(event, jumpHandler);
        });

        document.addEventListener('keydown', (e) => {
            if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
                this.jump();
            }
        });

        // Evento de reinício
        this.restartButton.getElement().onclick = () => this.restart();
    }

    jump() {
        if (!this.active || !this.player.jump()) return;

        // Auto-land após 900ms (simulando setTimeout)
        setTimeout(() => {
            if (this.active) {
                this.player.land();
            }
        }, 900);
    }

    start() {
        this.active = true;
        this.score = 0;
        this.updateScore();
        
        // Iniciar loop do jogo
        this.addInterval(() => this.update(), 10);
        
        // Sistema de pontuação
        this.addInterval(() => {
            if (this.active) {
                this.score++;
                this.updateScore();
                
                // Aumentar dificuldade a cada 500 pontos
                if (this.score % 500 === 0 && this.baseSpeed > 0.8) {
                    this.baseSpeed -= 0.1;
                    this.enemy.updateSpeed(this.baseSpeed);
                }
            }
        }, 200);
    }

    update() {
        if (!this.active) return;

        const playerPos = this.player.getPosition();
        const enemyPos = this.enemy.getCollisionRect();

        // Verificar colisão
        if (this.checkCollision(playerPos, enemyPos)) {
            this.gameOver();
        }
    }

    checkCollision(player, obstacle) {
        return (
            player.left < obstacle.right &&
            player.left + player.width > obstacle.left &&
            player.bottom < obstacle.bottom &&
            player.bottom + 220 > obstacle.top
        );
    }

    gameOver() {
        this.active = false;
        this.clearIntervals();

        // Parar animações
        this.enemy.getElement().style.animation = 'none';
        this.enemy.getElement().style.left = this.enemy.getCollisionRect().left + 'px';
        
        // Animação de derrota
        this.player.setSprite('arquivo/Sonic-Loss.gif');
        this.gameBox.getElement().classList.add('shake');

        // Transição para tela de game over
        setTimeout(() => {
            this.background.getElement().style.opacity = 0;
            
            setTimeout(() => {
                this.background.getElement().src = 'arquivo/GameoverSMB-1.png';
                this.background.getElement().style.opacity = 1;
                
                // Mostrar cena de game over
                this.gameplayScene.hide();
                this.gameOverScene.show();
            }, 400);
        }, 300);
    }

    restart() {
        this.clearIntervals();
        
        // Resetar elementos
        this.player.resetSprite();
        this.player.getElement().style.animation = '';
        this.player.getElement().style.width = '200px';
        
        this.enemy.getElement().style.animation = '';
        this.enemy.updateSpeed(2);
        
        this.background.getElement().src = 'arquivo/fundo.gif';
        this.background.getElement().style.opacity = 1;
        
        this.gameBox.getElement().classList.remove('shake');
        
        // Resetar cenas
        this.gameOverScene.hide();
        this.gameplayScene.show();
        
        // Reiniciar jogo
        this.baseSpeed = 2;
        this.start();
    }

    updateScore() {
        this.scoreDisplay.getElement().textContent = `Score: ${this.score}`;
    }

    addInterval(callback, interval) {
        const id = setInterval(callback, interval);
        this.intervals.push(id);
    }

    clearIntervals() {
        this.intervals.forEach(id => clearInterval(id));
        this.intervals = [];
    }

    // Método estático para criar e iniciar o jogo
    static createAndStart() {
        const game = new Game();
        game.start();
        return game;
    }
}

// Factory para criar diferentes tipos de jogos
class GameFactory {
    static createSonicGame() {
        const game = new Game();
        
        // Configurações específicas do jogo do Sonic
        game.player.setSprite('arquivo/Sonic.gif');
        game.enemy.setSprite('arquivo/Eggman.gif');
        game.background.getElement().src = 'arquivo/fundo.gif';
        
        return game;
    }
    
    static createCustomGame(playerSprite, enemySprite, backgroundSrc) {
        const game = new Game();
        
        game.player.setSprite(playerSprite);
        game.enemy.setSprite(enemySprite);
        game.background.getElement().src = backgroundSrc;
        
        return game;
    }
}


document.addEventListener('DOMContentLoaded', () => {
    const sonicGame = GameFactory.createSonicGame();
    sonicGame.start();
    window.game = sonicGame;
});