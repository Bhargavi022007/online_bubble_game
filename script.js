$(document).ready(function () {
    let score = 0;
    let timeLeft = 60;
    let gameActive = false;
    let timerInterval = null;
    let bubbleInterval = null;
    let soundEnabled = true;
    let audioContext = null;
    let musicInterval = null;

    const gameArea = $("#gameArea");

    const difficultySettings = {
        easy: { interval: 1000, minSize: 55, maxSize: 85, lifetime: 5000 },
        medium: { interval: 700, minSize: 40, maxSize: 70, lifetime: 3500 },
        hard: { interval: 450, minSize: 30, maxSize: 55, lifetime: 2200 }
    };

    const bubbleTypes = [
        { color: "#ff4d6d", points: 10 },
        { color: "#4361ee", points: 15 },
        { color: "#06d6a0", points: 20 },
        { color: "#9b5de5", points: 25 },
        { color: "#f15bb5", points: 30 }
    ];

    let highScore = Number(localStorage.getItem("bubbleHighScore")) || 0;
    $("#highScore").text(highScore);

    function initAudio() {
        if (!audioContext) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioContext = new AudioContextClass();
        }
        if (audioContext && audioContext.state === "suspended") audioContext.resume();
    }

    function playSound(frequency, duration, type = "sine") {
        if (!soundEnabled || !audioContext) return;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        gain.gain.setValueAtTime(0.12, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    }

    function startMusic() {
        if (!soundEnabled || musicInterval !== null) return;

        const notes = [262, 330, 392, 330, 294, 349, 440, 349];
        let index = 0;

        musicInterval = setInterval(function () {
            if (soundEnabled && gameActive) {
                playSound(notes[index], 0.22);
                index = (index + 1) % notes.length;
            }
        }, 650);
    }

    function stopMusic() {
        clearInterval(musicInterval);
        musicInterval = null;
    }

    $("#soundBtn").on("click", function () {
        soundEnabled = !soundEnabled;
        $(this).text(soundEnabled ? "🔊 Sound ON" : "🔇 Sound OFF");

        if (soundEnabled) {
            initAudio();
            if (gameActive) startMusic();
        } else {
            stopMusic();
        }
    });

    function updateScore(points) {
        score += points;
        $("#score").text(score);

        if (score > highScore) {
            highScore = score;
            localStorage.setItem("bubbleHighScore", highScore);
            $("#highScore").text(highScore);
        }
    }

    function createBubble() {
        if (!gameActive) return;

        const settings = difficultySettings[$("#difficulty").val()];
        const size = Math.floor(Math.random() * (settings.maxSize - settings.minSize + 1)) + settings.minSize;
        const areaWidth = gameArea.innerWidth();
        const areaHeight = gameArea.innerHeight();

        const left = Math.random() * Math.max(0, areaWidth - size);
        const top = Math.random() * Math.max(0, areaHeight - size);
        const isGold = Math.random() < 0.10;

        let bubble;
        if (isGold) {
            bubble = $('<div class="bubble gold">+50</div>');
            bubble.data("points", 50);
        } else {
            const type = bubbleTypes[Math.floor(Math.random() * bubbleTypes.length)];
            bubble = $('<div class="bubble"></div>');
            bubble.css("background", `radial-gradient(circle at 30% 25%, white, ${type.color}, ${type.color})`);
            bubble.text("+" + type.points);
            bubble.data("points", type.points);
        }

        bubble.css({
            width: size + "px",
            height: size + "px",
            left: left + "px",
            top: top + "px",
            fontSize: "15px"
        });

        gameArea.append(bubble);

        setTimeout(function () {
            if (bubble.parent().length && !bubble.hasClass("pop-animation")) {
                bubble.fadeOut(250, function () { $(this).remove(); });
            }
        }, settings.lifetime);
    }

    gameArea.on("click", ".bubble", function () {
        if (!gameActive) return;

        const bubble = $(this);
        if (bubble.hasClass("pop-animation")) return;

        const points = bubble.data("points");
        updateScore(points);
        playSound(points === 50 ? 850 : 500 + points * 5, 0.15);
        bubble.addClass("pop-animation");

        setTimeout(function () { bubble.remove(); }, 250);
    });

    function startTimer() {
        timerInterval = setInterval(function () {
            if (!gameActive) return;

            timeLeft--;
            $("#timer").text(timeLeft);
            $("#timerProgress").css("width", (timeLeft / 60 * 100) + "%");

            if (timeLeft <= 10) {
                $("#timerProgress").css("background", "linear-gradient(90deg,#ff416c,#ff4b2b)");
            }

            if (timeLeft <= 0) endGame();
        }, 1000);
    }

    function startBubbleGeneration() {
        clearInterval(bubbleInterval);
        const settings = difficultySettings[$("#difficulty").val()];
        bubbleInterval = setInterval(createBubble, settings.interval);
    }

    function startGame() {
        clearInterval(timerInterval);
        clearInterval(bubbleInterval);
        stopMusic();

        score = 0;
        timeLeft = 60;
        gameActive = true;

        $("#score").text(score);
        $("#timer").text(timeLeft);
        $("#timerProgress")
            .css("width", "100%")
            .css("background", "linear-gradient(90deg,#00c9a7,#92fe9d)");

        $(".bubble").remove();
        $("#welcomeScreen, #gameOverScreen").addClass("hidden");

        initAudio();
        startTimer();
        startBubbleGeneration();
        startMusic();

        for (let i = 0; i < 5; i++) createBubble();
    }

    function endGame() {
        if (!gameActive) return;

        gameActive = false;
        clearInterval(timerInterval);
        clearInterval(bubbleInterval);
        stopMusic();
        $(".bubble").remove();

        $("#finalScore").text(score);

        if (score >= 300) {
            $("#resultMessage").text("Amazing! You are a Bubble Pop Champion! 🏆");
        } else if (score >= 150) {
            $("#resultMessage").text("Great job! You have excellent popping skills! 🌟");
        } else {
            $("#resultMessage").text("Good try! Play again and beat your record! 💪");
        }

        $("#gameOverScreen").removeClass("hidden");
    }

    $("#startBtn, #playAgainBtn").on("click", startGame);

    $("#difficulty").on("change", function () {
        if (gameActive) startBubbleGeneration();
    });
});
