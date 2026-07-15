class LeafApp {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.startBtn = document.getElementById('startBtn');
        this.introScreen = document.getElementById('introScreen');
        this.mainScreen = document.getElementById('mainScreen');
        this.background = document.querySelector('.background');
        this.leavesContainer = document.getElementById('leavesContainer');
        this.leafPopup = document.getElementById('leafPopup');
        this.leafText = document.getElementById('leafText');
        this.leafAuthor = document.getElementById('leafAuthor');
        this.handIndicator = document.getElementById('handIndicator');
        this.closeBtn = document.getElementById('closeBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.toggleCameraBtn = document.getElementById('toggleCameraBtn');
        
        this.hands = null;
        this.isCameraActive = false;
        this.currentFacingMode = 'user';
        this.isPinching = false;
        this.lastActionTime = 0;
        this.lastWristY = undefined;
        this.leaves = [];
        this.leafCount = 15;
        
        this.pinchStartTime = null;
        this.isFist = false;
        this.fistStartTime = null;
        this.fistConfirmed = false;
        this.smoothX = 0;
        this.smoothY = 0;
        this.lastHandTime = 0;
        this.wasOpenPalm = false;
        this.wasFist = false;
        
        this.init();
    }
    
    init() {
        this.startBtn.addEventListener('click', () => this.startExperience());
        this.closeBtn.addEventListener('click', () => this.closeLeafPopup());
        this.resetBtn.addEventListener('click', () => this.resetLeaves());
        this.toggleCameraBtn.addEventListener('click', () => this.toggleCamera());
        
        this.createLeaves();
    }
    
    startExperience() {
        console.log('Starting experience...');
        
        this.introScreen.style.display = 'none';
        if (this.background) {
            this.background.style.display = 'none';
        }
        this.mainScreen.style.display = 'block';
        
        console.log('Screen changed, creating leaves...');
        this.createLeaves();
        
        this.initCameraAndHands();
    }
    
    async initCameraAndHands() {
        try {
            console.log('Starting camera...');
            await this.startCamera();
            
            await new Promise(resolve => {
                if (this.video.readyState >= 2) {
                    resolve();
                } else {
                    this.video.addEventListener('loadeddata', resolve);
                }
            });
            
            console.log('Initializing hands...');
            await this.initHands();
            
            console.log('Experience started successfully!');
        } catch (error) {
            console.error('Error starting camera/hands:', error);
        }
    }
    
    async startCamera() {
        try {
            let stream;
            
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: this.currentFacingMode }
                });
            } catch (firstError) {
                if (firstError.name === 'OverconstrainedError') {
                    console.warn('facingMode约束不兼容，尝试降级...');
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                } else {
                    throw firstError;
                }
            }
            
            this.video.srcObject = stream;
            await this.video.play();
            this.isCameraActive = true;
            console.log('摄像头启动成功');
        } catch (error) {
            console.error('Camera access failed:', error.name, error.message);
            
            let message = '';
            switch (error.name) {
                case 'NotAllowedError':
                    message = '您拒绝了摄像头权限。请在浏览器设置中允许摄像头访问，或直接点击叶子进行体验。';
                    break;
                case 'NotFoundError':
                    message = '未检测到摄像头设备。您可以直接点击叶子进行体验。';
                    break;
                case 'NotReadableError':
                    message = '摄像头被其他应用占用。请关闭其他使用摄像头的程序后重试。';
                    break;
                case 'OverconstrainedError':
                    message = '摄像头参数不兼容。已尝试自动降级，若仍失败请直接点击叶子体验。';
                    break;
                case 'SecurityError':
                    message = '安全策略阻止了摄像头访问。请确保使用 localhost 或 HTTPS 访问。';
                    break;
                default:
                    message = `无法访问摄像头 (${error.name})。您可以直接点击叶子进行体验。`;
            }
            
            alert(message);
        }
    }
    
    async toggleCamera() {
        if (!this.isCameraActive) return;
        
        this.currentFacingMode = this.currentFacingMode === 'user' ? 'environment' : 'user';
        
        if (this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
        }
        
        await this.startCamera();
    }
    
    async initHands() {
        return new Promise((resolve) => {
            const checkAndInit = () => {
                if (!window.Hands) {
                    console.warn('MediaPipe Hands not loaded, retrying...');
                    setTimeout(checkAndInit, 100);
                    return;
                }
                
                console.log('Initializing MediaPipe Hands...');
                
                this.hands = new Hands({
                    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
                });
                
                this.hands.setOptions({
                    maxNumHands: 1,
                    modelComplexity: 0,
                    minDetectionConfidence: 0.5,
                    minTrackingConfidence: 0.5
                });
                
                this.hands.onResults((results) => this.onHandsResults(results));
                
                console.log('Using manual video processing...');
                this.processVideo();
                resolve();
            };
            
            checkAndInit();
        });
    }
    
    processVideo() {
        if (!this.video || !this.hands) {
            console.warn('processVideo: video or hands not ready');
            setTimeout(() => this.processVideo(), 100);
            return;
        }
        
        console.log('processVideo: starting video processing loop');
        
        const process = async () => {
            if (this.isCameraActive && this.video.readyState >= 2) {
                await this.hands.send({ image: this.video });
            } else if (!this.isCameraActive) {
                console.debug('processVideo: camera not active');
            } else if (this.video.readyState < 2) {
                console.debug('processVideo: video not ready, state:', this.video.readyState);
            }
            requestAnimationFrame(process);
        };
        
        process();
    }
    
    countFingers(landmarks) {
        let count = 0;
        
        for (const [tipIdx, mcpIdx] of [[8, 5], [12, 9], [16, 13], [20, 17]]) {
            if (landmarks[tipIdx].y < landmarks[mcpIdx].y) {
                count++;
            }
        }
        
        const wristX = landmarks[0].x;
        const thumbTipX = landmarks[4].x;
        const thumbMcpX = landmarks[1].x;
        
        if (wristX < thumbMcpX) {
            if (thumbTipX > thumbMcpX) count++;
        } else {
            if (thumbTipX < thumbMcpX) count++;
        }
        
        return count;
    }
    
    onHandsResults(results) {
        const now = Date.now();
        
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            if (now - this.lastHandTime > 1500) {
                this.handIndicator.classList.remove('active', 'fading');
                this.clearLeafHighlight();
            } else if (now - this.lastHandTime > 300) {
                this.handIndicator.classList.add('fading');
            }
            
            if (now - this.lastHandTime > 2000) {
                this.isPinching = false;
                this.pinchStartTime = null;
                this.isFist = false;
                this.fistStartTime = null;
                this.fistConfirmed = false;
            }
            return;
        }
        
        if (Math.random() < 0.02) {
            console.debug('onHandsResults: detected hand, landmarks count:', results.multiHandLandmarks[0].length);
        }
        
        this.lastHandTime = now;
        this.handIndicator.classList.add('active');
        this.handIndicator.classList.remove('fading');
        
        const landmarks = results.multiHandLandmarks[0];
        
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];
        
        const indexMcp = landmarks[5];
        const middleMcp = landmarks[9];
        const ringMcp = landmarks[13];
        const pinkyMcp = landmarks[17];
        
        const thumbIndexDistance = this.calculateDistance(thumbTip, indexTip);
        const isPinchingNow = thumbIndexDistance < 0.05;
        
        let fingerCount = 0;
        const wristY = landmarks[0].y;
        
        const indexExtended = indexTip.y < wristY - 0.08;
        const middleExtended = middleTip.y < wristY - 0.08;
        const ringExtended = ringTip.y < wristY - 0.08;
        const pinkyExtended = pinkyTip.y < wristY - 0.08;
        
        if (indexExtended) fingerCount++;
        if (middleExtended) fingerCount++;
        if (ringExtended) fingerCount++;
        if (pinkyExtended) fingerCount++;
        
        const thumbExtended = landmarks[4].x > landmarks[3].x && landmarks[4].x > landmarks[2].x;
        const thumbExtendedLeft = landmarks[4].x < landmarks[3].x && landmarks[4].x < landmarks[2].x;
        if (thumbExtended || thumbExtendedLeft) fingerCount++;
        
        const currentIsOpenPalm = fingerCount >= 4;
        const isFistNow = fingerCount <= 1;
        
        console.debug(`Pinch: ${isPinchingNow} (${thumbIndexDistance.toFixed(4)}), Finger count: ${fingerCount}, Fist: ${isFistNow}, Open: ${currentIsOpenPalm}`);
        
        const rawX = (1 - indexTip.x) * window.innerWidth;
        const rawY = indexTip.y * window.innerHeight;
        
        const indicatorRadius = 15;
        const margin = 50;
        let indexX = Math.max(margin + indicatorRadius, Math.min(window.innerWidth - margin - indicatorRadius, rawX));
        let indexY = Math.max(margin + indicatorRadius, Math.min(window.innerHeight - margin - indicatorRadius, rawY));
        
        const smoothFactor = 0.45;
        const maxMovePerFrame = 80;
        const dx = indexX - this.smoothX;
        const dy = indexY - this.smoothY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > maxMovePerFrame) {
            const ratio = maxMovePerFrame / distance;
            indexX = this.smoothX + dx * ratio;
            indexY = this.smoothY + dy * ratio;
        }
        
        this.smoothX = this.smoothX * (1 - smoothFactor) + indexX * smoothFactor;
        this.smoothY = this.smoothY * (1 - smoothFactor) + indexY * smoothFactor;
        
        this.updateHandCursor(this.smoothX, this.smoothY);
        
        const isPopupVisible = this.leafPopup.style.display === 'flex';
        
        if (!isPopupVisible) {
            const nearestLeaf = this.findNearestLeaf(this.smoothX, this.smoothY);
            
            if (nearestLeaf && nearestLeaf.distance < 100) {
                this.highlightLeaf(nearestLeaf.leaf);
            } else {
                this.clearLeafHighlight();
            }
        }
        
        if (!isPopupVisible) {
            if (isFistNow) {
                this.wasFist = true;
                this.pinchStartTime = null;
                console.log('Fist detected');
            } else if (currentIsOpenPalm && this.wasFist) {
                if (now - this.lastActionTime > 500) {
                    this.resetLeaves();
                    this.lastActionTime = now;
                    console.log('Fist then open palm, triggering reset');
                }
                this.wasFist = false;
                this.pinchStartTime = null;
            } else if (!isFistNow && !currentIsOpenPalm) {
                this.wasFist = false;
            }
        }
        
        if (isPinchingNow && !isFistNow) {
            if (!this.pinchStartTime) {
                this.pinchStartTime = now;
            }
            if (now - this.pinchStartTime > 150 && now - this.lastActionTime > 500) {
                if (!isPopupVisible) {
                    const nearestLeaf = this.findNearestLeaf(this.smoothX, this.smoothY);
                    if (nearestLeaf && nearestLeaf.distance < 100) {
                        this.showLeafContent(nearestLeaf.leaf);
                    }
                }
                this.lastActionTime = now;
                this.pinchStartTime = null;
            }
        } else {
            this.pinchStartTime = null;
        }
        
        if (isPopupVisible && !isPinchingNow) {
            const closeBtnRect = this.closeBtn.getBoundingClientRect();
            
            const isOverCloseBtn = this.smoothX >= closeBtnRect.left && 
                                   this.smoothX <= closeBtnRect.right && 
                                   this.smoothY >= closeBtnRect.top && 
                                   this.smoothY <= closeBtnRect.bottom;
            
            const isNearCloseBtn = this.smoothX >= closeBtnRect.left - 50 && 
                                   this.smoothX <= closeBtnRect.right + 50 && 
                                   this.smoothY >= closeBtnRect.top - 50 && 
                                   this.smoothY <= closeBtnRect.bottom + 50;
            
            if (isNearCloseBtn) {
                this.closeBtn.classList.add('near-finger');
            } else {
                this.closeBtn.classList.remove('near-finger');
            }
            
            if (isOverCloseBtn && (now - this.lastActionTime > 800)) {
                this.closeLeafPopup();
                this.lastActionTime = now;
                this.closeBtn.classList.remove('near-finger');
            }
        }
    }
    
    calculateDistance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    updateHandCursor(x, y) {
        this.handIndicator.style.left = `${x}px`;
        this.handIndicator.style.top = `${y}px`;
    }
    
    findNearestLeaf(x, y) {
        let nearestLeaf = null;
        let minDistance = Infinity;
        
        this.leaves.forEach(leaf => {
            if (leaf.classList.contains('picked') || leaf.classList.contains('falling')) {
                return;
            }
            
            const rect = leaf.getBoundingClientRect();
            const leafCenterX = rect.left + rect.width / 2;
            const leafCenterY = rect.top + rect.height / 2;
            
            const distance = Math.sqrt(
                Math.pow(x - leafCenterX, 2) + Math.pow(y - leafCenterY, 2)
            );
            
            if (distance < minDistance) {
                minDistance = distance;
                nearestLeaf = leaf;
            }
        });
        
        return nearestLeaf ? { leaf: nearestLeaf, distance: minDistance } : null;
    }
    
    highlightLeaf(leaf) {
        if (this.highlightedLeaf && this.highlightedLeaf !== leaf) {
            this.highlightedLeaf.classList.remove('highlighted');
        }
        leaf.classList.add('highlighted');
        this.highlightedLeaf = leaf;
    }
    
    clearLeafHighlight() {
        if (this.highlightedLeaf) {
            this.highlightedLeaf.classList.remove('highlighted');
            this.highlightedLeaf = null;
        }
    }
    
    getRandomLeafImage() {
        const rand = Math.random();
        if (rand < 0.15) return 'assets/images/leaf_1.png';
        if (rand < 0.30) return 'assets/images/leaf_2.png';
        if (rand < 0.45) return 'assets/images/leaf_3.png';
        if (rand < 0.60) return 'assets/images/leaf_4.png';
        if (rand < 0.75) return 'assets/images/leaf_5.png';
        if (rand < 0.90) return 'assets/images/leaf_6.png';
        return 'assets/images/leaf_7.png?v=2';
    }

    createLeaves() {
        const screenWidth = window.innerWidth;
        const leafCount = Math.floor(screenWidth / 70) * 7;
        
        for (let i = 0; i < leafCount; i++) {
            const leaf = document.createElement('div');
            leaf.className = 'leaf';
            
            leaf.style.left = `${Math.random() * 100}%`;
            leaf.style.bottom = `${Math.random() * 45}%`;
            leaf.style.transform = `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random() * 0.7})`;
            leaf.style.animationDelay = `${Math.random() * 5}s`;
            leaf.style.animationDuration = `${4 + Math.random() * 4}s`;
            leaf.style.zIndex = Math.floor(Math.random() * 20);
            
            const leafImage = this.getRandomLeafImage();
            leaf.innerHTML = `
                <img src="${leafImage}" alt="leaf" style="width: 100%; height: 100%; object-fit: contain;"/>
            `;
            
            leaf.addEventListener('click', () => this.showLeafContent(leaf));
            
            this.leavesContainer.appendChild(leaf);
            this.leaves.push(leaf);
        }
    }
    
    adjustColor(color, amount) {
        const hex = color.replace('#', '');
        const r = Math.max(0, Math.min(255, parseInt(hex.substring(0, 2), 16) + amount));
        const g = Math.max(0, Math.min(255, parseInt(hex.substring(2, 4), 16) + amount));
        const b = Math.max(0, Math.min(255, parseInt(hex.substring(4, 6), 16) + amount));
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    pickLeaf() {
        const availableLeaves = this.leaves.filter(leaf => !leaf.classList.contains('picked') && !leaf.classList.contains('falling'));
        
        if (availableLeaves.length === 0) {
            return;
        }
        
        const randomLeaf = availableLeaves[Math.floor(Math.random() * availableLeaves.length)];
        this.showLeafContent(randomLeaf);
    }
    
    showLeafContent(leafElement) {
        const leafData = getRandomLeaf();
        
        this.leafText.textContent = leafData.text;
        this.leafAuthor.textContent = leafData.author ? `—— ${leafData.author}` : '';
        
        leafElement.classList.add('picked');
        
        setTimeout(() => {
            this.leafPopup.style.display = 'flex';
            this.lastWristY = undefined;
        }, 500);
    }
    
    closeLeafPopup() {
        this.leafPopup.style.display = 'none';
        
        const pickedLeaf = this.leaves.find(leaf => leaf.classList.contains('picked'));
        if (pickedLeaf) {
            pickedLeaf.classList.remove('picked');
            pickedLeaf.classList.add('returning');
            
            setTimeout(() => {
                pickedLeaf.classList.remove('returning');
                pickedLeaf.style.bottom = `${Math.random() * 45}%`;
                pickedLeaf.style.left = `${Math.random() * 100}%`;
                pickedLeaf.style.transform = `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random() * 0.7})`;
            }, 1500);
        }
    }
    
    resetLeaves() {
        this.leaves.forEach((leaf, index) => {
            leaf.classList.remove('picked', 'returning', 'falling-1', 'falling-2', 'falling-3', 'falling-4');
            
            const randomAnim = Math.floor(Math.random() * 4) + 1;
            const randomDelay = Math.random() * 1;
            
            leaf.style.animationDelay = `${randomDelay}s`;
            leaf.classList.add(`falling-${randomAnim}`);
            
            const animDuration = randomAnim === 1 ? 4000 : randomAnim === 2 ? 4500 : randomAnim === 3 ? 3500 : 5000;
            
            setTimeout(() => {
                leaf.classList.remove('falling-1', 'falling-2', 'falling-3', 'falling-4');
                leaf.style.bottom = `${Math.random() * 45}%`;
                leaf.style.left = `${Math.random() * 100}%`;
                leaf.style.transform = `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random() * 0.7})`;
                leaf.style.animationDelay = '0s';
            }, (randomDelay * 1000) + animDuration + 200);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new LeafApp();
});