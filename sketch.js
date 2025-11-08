// --- 전역 변수 설정 ---
let player;
let obstacles = [];
let coins = [];
let score = 0;
let gameState = 'START'; // START, PLAY, GAMEOVER, WIN, PAUSE
let gameStateBeforeWardrobe = 'PLAY';
const LANE_COUNT = 3;
let laneWidth;
let playerLane = 1;
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 400;
const WIN_SCORE = 50000;
let gameSpeed = 5; 

// ⭐ 캐릭터 커스터마이징 변수
let isFemale = false; // 기본은 남자 캐릭터
let clothesColor = '#4CAF50';
let accessoryColor = '#FFD700';
let backgroundType = 0;
let restartButton = null;

// --- P5.JS setup 함수: 초기 설정 ---
function setup() {
    let canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
    canvas.parent('game-container');
    laneWidth = CANVAS_WIDTH / LANE_COUNT;
    player = new Player(CANVAS_HEIGHT - 50); 
    
    setupEventListeners();
}

function setupEventListeners() {
    document.getElementById('wardrobe-btn').addEventListener('click', toggleWardrobe);
    document.getElementById('close-wardrobe').addEventListener('click', toggleWardrobe);
    
    document.getElementById('clothes-color').addEventListener('input', (e) => {
        clothesColor = e.target.value;
    });
    document.getElementById('accessory-color').addEventListener('input', (e) => {
        accessoryColor = e.target.value;
    });

    // ⭐ 남자 캐릭터 선택 리스너
    document.getElementById('char-male').addEventListener('click', () => {
        isFemale = false;
        updateCharSelectionButtons(document.getElementById('char-male'));
    });
    // ⭐ 여자 캐릭터 선택 리스너
    document.getElementById('char-female').addEventListener('click', () => {
        isFemale = true;
        updateCharSelectionButtons(document.getElementById('char-female'));
    });
}

function updateCharSelectionButtons(clickedButton) {
    document.querySelectorAll('.char-btn').forEach(btn => btn.classList.remove('active'));
    clickedButton.classList.add('active');
}

// --- P5.JS draw 함수: 게임 루프 ---
function draw() {
    drawBackground();

    if (gameState !== 'GAMEOVER' && gameState !== 'WIN') {
        player.show();
    }
    
    if (gameState === 'PLAY') {
        
        // 🚀 난이도 상승 로직
        gameSpeed = 5 + min(10, floor(score / 5000) * 0.5); 
        let spawnRate = 0.01 + min(0.015, gameSpeed * 0.0015);
        
        backgroundType = floor(score / 15000) % 3; 

        player.update();

        // 장애물 및 코인 생성 (난이도에 따라 확률 증가)
        if (random(1) < spawnRate) {
            spawnObstacle();
        }
        if (random(1) < spawnRate * 1.5) {
            spawnCoin();
        }

        // 장애물 처리
        for (let i = obstacles.length - 1; i >= 0; i--) {
            obstacles[i].update();
            obstacles[i].show();

            if (checkCollision(player, obstacles[i])) {
                gameState = 'GAMEOVER';
                break;
            }

            if (obstacles[i].y > height) {
                obstacles.splice(i, 1);
                score++;
            }
        }
        
        // 코인 처리
        for (let i = coins.length - 1; i >= 0; i--) {
            coins[i].update();
            coins[i].show();

            if (checkCollision(player, coins[i])) {
                score += 100;
                coins.splice(i, 1);
            } else if (coins[i].y > height) {
                coins.splice(i, 1);
            }
        }
        
        updateScoreBoard();

        if (score >= WIN_SCORE) {
            gameState = 'WIN';
        }

    } else if (gameState === 'START') {
        displayMessage("도망자 추격전", "Spacebar를 눌러 시작하세요.");
    } else if (gameState === 'GAMEOVER') {
        displayGameOverPopup();
    } else if (gameState === 'WIN') {
        displayMessage("도둑 검거 성공!", `축하합니다! ${floor(score)}점으로 승리!\nR을 눌러 다시 시작`);
    } else if (gameState === 'PAUSE') {
        displayMessage("일시정지", "옷장 메뉴를 닫으면 게임이 재개됩니다.");
    }
}

// --- P5.JS 키 입력 처리 (이전과 동일) ---
function keyPressed() {
    if (gameState === 'PLAY') {
        if (key === 'a' || keyCode === LEFT_ARROW) {
            player.moveLane(-1);
        } else if (key === 'd' || keyCode === RIGHT_ARROW) {
            player.moveLane(1);
        }

        if (keyCode === 32) { // SPACE
            player.jump();
        }

        if (key === 's' || keyCode === DOWN_ARROW) {
            player.crouch(true);
        }
    } else if (gameState === 'START' && keyCode === 32) {
        resetGame();
        gameState = 'PLAY';
    } 
    else if ((gameState === 'GAMEOVER' || gameState === 'WIN') && (key === 'r' || key === 'R')) {
        resetGame();
        gameState = 'PLAY';
    }
}

function keyReleased() {
    if (gameState === 'PLAY') {
        if (key === 's' || keyCode === DOWN_ARROW) {
            player.crouch(false);
        }
    }
}

// --- 캐릭터 클래스 정의 ---
class Player {
    constructor(y) {
        this.w = 30;
        this.h = 40;
        this.originalH = this.h;
        this.y = y - this.h;
        this.vy = 0;
        this.gravity = 0.8;
        this.isJumping = false;
        this.isCrouching = false;
        this.x = laneToX(playerLane, this.w); 
    }

    moveLane(dir) {
        let newLane = playerLane + dir;
        if (newLane >= 0 && newLane < LANE_COUNT) {
            playerLane = newLane;
            this.x = laneToX(playerLane, this.w); 
        }
    }

    jump() {
        if (!this.isJumping && !this.isCrouching) {
            this.isJumping = true;
            this.vy = -15;
        }
    }

    crouch(isCrouching) {
        this.isCrouching = isCrouching;
        if (isCrouching) {
            this.h = this.originalH / 2;
            this.y = CANVAS_HEIGHT - 50 - this.h;
        } else {
            this.h = this.originalH;
            this.y = CANVAS_HEIGHT - 50 - this.h;
        }
    }

    update() {
        if (this.isJumping) {
            this.y += this.vy;
            this.vy += this.gravity;
            
            if (this.y >= CANVAS_HEIGHT - 50 - this.h) {
                this.y = CANVAS_HEIGHT - 50 - this.h;
                this.isJumping = false;
                this.vy = 0;
            }
        }
    }

    // ⭐ 캐릭터 그리기 함수: isFemale에 따라 외형 변경
    show() {
        noStroke();
        
        // 1. 머리
        fill(255, 200, 180);
        ellipse(this.x + this.w / 2, this.y + this.h / 4, this.w * 0.8, this.w * 0.8);
        
        // 2. 옷 (몸통)
        fill(clothesColor);
        rect(this.x, this.y + this.h / 2, this.w, this.h / 2);
        
        // 3. 악세사리
        fill(accessoryColor);
        if (isFemale) {
            // 여자사람: 머리핀/리본
            rect(this.x + this.w * 0.6, this.y + 5, 5, 10); 
            // 다리 (옵션)
            rect(this.x, this.y + this.h - 5, this.w / 2, 5);
            rect(this.x + this.w / 2, this.y + this.h - 5, this.w / 2, 5);
        } else {
            // 남자사람: 모자
            rect(this.x + this.w / 4, this.y, this.w / 2, 5);
             // 다리 (옵션)
            rect(this.x, this.y + this.h - 5, this.w, 5);
        }
    }
}

// --- 장애물 및 코인 클래스 (이전과 동일) ---
class Obstacle {
    constructor(lane) {
        this.w = 20;
        this.h = random() < 0.5 ? 20 : 50; 
        this.x = laneToX(lane, this.w); 
        this.y = -this.h;
        this.lane = lane;
    }

    update() {
        this.y += gameSpeed;
    }

    show() {
        fill(255, 50, 50);
        rect(this.x, this.y, this.w, this.h);
    }
}

class Coin {
    constructor(lane) {
        this.r = 10;
        this.w = this.r * 2; 
        this.x = laneToX(lane, this.w); 
        this.y = -this.r;
        this.lane = lane;
    }

    update() {
        this.y += gameSpeed;
    }

    show() {
        fill(255, 223, 0);
        ellipse(this.x, this.y, this.r * 2);
    }
}

// --- 유틸리티 함수 (이전과 동일) ---

function laneToX(lane, objectWidth) {
    return lane * laneWidth + laneWidth / 2 - objectWidth / 2;
}

function spawnObstacle() {
    let lane = floor(random(LANE_COUNT));
    obstacles.push(new Obstacle(lane));
}

function spawnCoin() {
    let lane = floor(random(LANE_COUNT));
    coins.push(new Coin(lane));
}

function checkCollision(p, obj) {
    let pX = p.x;
    let pY = p.y;
    let pW = p.w;
    let pH = p.h;

    if (obj instanceof Coin) {
        let distSq = dist(pX + pW / 2, pY + pH / 2, obj.x, obj.y);
        return distSq < pow((pW / 3 + obj.r), 2);
    } 
    else if (obj instanceof Obstacle) {
        return (
            pX < obj.x + obj.w &&
            pX + pW > obj.x &&
            pY < obj.y + obj.h &&
            pY + pH > obj.y
        );
    }
    return false;
}

function displayMessage(title, subtitle) {
    fill(0, 0, 0, 180);
    rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    textAlign(CENTER);
    fill(255);
    textSize(36);
    text(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
    
    textSize(20);
    text(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
}

function displayGameOverPopup() {
    fill(0, 0, 0, 180);
    rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    let boxW = 300;
    let boxH = 200;
    let boxX = CANVAS_WIDTH / 2 - boxW / 2;
    let boxY = CANVAS_HEIGHT / 2 - boxH / 2;
    fill(255);
    rect(boxX, boxY, boxW, boxH, 10);
    
    textAlign(CENTER);
    fill(0);
    
    textSize(30);
    text("게임 오버", CANVAS_WIDTH / 2, boxY + 50);
    
    textSize(18);
    text(`도둑에게 당했다...`, CANVAS_WIDTH / 2, boxY + 90);
    text(`최종 점수: ${floor(score)}`, CANVAS_WIDTH / 2, boxY + 120);

    let btnW = 120;
    let btnH = 40;
    let btnX = CANVAS_WIDTH / 2 - btnW / 2;
    let btnY = boxY + 145; 
    
    restartButton = {x: btnX, y: btnY, w: btnW, h: btnH};

    fill(69, 179, 157);
    rect(btnX, btnY, btnW, btnH, 5);
    
    fill(255);
    textSize(20);
    text("다시하기", CANVAS_WIDTH / 2, btnY + 28);
}

function mousePressed() {
    if (gameState === 'GAMEOVER' && restartButton) {
        if (mouseX > restartButton.x && mouseX < restartButton.x + restartButton.w &&
            mouseY > restartButton.y && mouseY < restartButton.y + restartButton.h) {
            
            resetGame();
            gameState = 'PLAY';
            restartButton = null;
        }
    }
}

function resetGame() {
    score = 0;
    obstacles = [];
    coins = [];
    playerLane = 1;
    player = new Player(CANVAS_HEIGHT - 50);
    gameSpeed = 5;
    updateScoreBoard();
}

function updateScoreBoard() {
    document.getElementById('current-score').innerText = floor(score);
}

function toggleWardrobe() {
    const wardrobeMenu = document.getElementById('wardrobe-menu');
    wardrobeMenu.classList.toggle('hidden');
    
    const wardrobeOpen = !wardrobeMenu.classList.contains('hidden');

    if (wardrobeOpen) {
        gameStateBeforeWardrobe = gameState; 
        gameState = 'PAUSE'; 
        document.getElementById('wardrobe-btn').classList.add('hidden');
    } else {
        if (gameState === 'PAUSE' && (gameStateBeforeWardrobe === 'PLAY' || gameStateBeforeWardrobe === 'START')) {
             gameState = 'PLAY'; 
        } else if (gameState === 'PAUSE') {
            gameState = gameStateBeforeWardrobe;
        }
        document.getElementById('wardrobe-btn').classList.remove('hidden');
    }
}


function drawBackground() {
    let groundY = CANVAS_HEIGHT - 50;

    if (backgroundType === 0) { // 주택가 (낮)
        background(135, 206, 235);
        fill(100, 100, 100); 
        rect(0, groundY - 100, CANVAS_WIDTH, 100);
    } else if (backgroundType === 1) { // 도심 (석양)
        background(255, 165, 0); 
        fill(80, 80, 80); 
        rect(0, groundY - 150, CANVAS_WIDTH, 150);
    } else { // 야경 (밤)
        background(25, 25, 112); 
        fill(40, 40, 40); 
        rect(0, groundY - 150, CANVAS_WIDTH, 150);
    }

    fill(169, 169, 169);
    rect(0, groundY, CANVAS_WIDTH, 50);

    stroke(255, 255, 0);
    strokeWeight(4);
    for (let i = 1; i < LANE_COUNT; i++) {
        line(i * laneWidth, groundY, i * laneWidth, CANVAS_HEIGHT);
    }
    noStroke();
}