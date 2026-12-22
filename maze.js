const CARD_COUNT = 54;
const CARD_FACE_FILES = [
    "CLUB-A.svg", "CLUB-2.svg", "CLUB-3.svg", "CLUB-4.svg", "CLUB-5.svg", "CLUB-6.svg", "CLUB-7.svg", "CLUB-8.svg", "CLUB-9.svg", "CLUB-10.svg", "CLUB-J.svg", "CLUB-Q.svg", "CLUB-K.svg",
    "DIAMOND-A.svg", "DIAMOND-2.svg", "DIAMOND-3.svg", "DIAMOND-4.svg", "DIAMOND-5.svg", "DIAMOND-6.svg", "DIAMOND-7.svg", "DIAMOND-8.svg", "DIAMOND-9.svg", "DIAMOND-10.svg", "DIAMOND-J.svg", "DIAMOND-Q.svg", "DIAMOND-K.svg",
    "HEART-A.svg", "HEART-2.svg", "HEART-3.svg", "HEART-4.svg", "HEART-5.svg", "HEART-6.svg", "HEART-7.svg", "HEART-8.svg", "HEART-9.svg", "HEART-10.svg", "HEART-J.svg", "HEART-Q.svg", "HEART-K.svg",
    "SPADE-A.svg", "SPADE-2.svg", "SPADE-3.svg", "SPADE-4.svg", "SPADE-5.svg", "SPADE-6.svg", "SPADE-7.svg", "SPADE-8.svg", "SPADE-9.svg", "SPADE-10.svg", "SPADE-J.svg", "SPADE-Q.svg", "SPADE-K.svg",
    "JOKER-1.svg", "JOKER-2.svg"
];
let BACK_BG = "#f5f1e8";
let BACK_MAZE = "#1a2433";
const MAZE_SEED = 12311;
const MAZE_COLS = 55;
const MAZE_ROWS = 77;
const MAZE_TILE = 5;
const EDGE_BLEED_EXTENSION = 40;
const StackPositions = true;
const StackName = "Mnemonica";
const SIDE_EDGE_RUN_SEGMENTS = [
    "aa", "ww", "aaaa", "w", "aaaa", "w", "aaaa", "ww", "aaaa", "w",
    "aaaa", "w", "aaaa", "ww", "aaaa", "ww", "aaaa", "w", "aaaa", "w",
    "aaaa", "ww", "aaaa", "w", "aaaa", "w", "aaaa", "ww"
];
const TOP_BOTTOM_EDGE_RUN_SEGMENTS = [
    "aaa", "ww", "aaaa", "w", "aaaa", "w", "aaaa", "w",
    "aaaa", "ww", "aaaa", "ww", "aaaa", "w", "aaaa", "w", "aaaa", "w",
    "aaaa", "ww", "aa"
];
const SUIT_EDGE_PATTERNS = {
    HEART: [false, false, true, true], // wwaa
    SPADE: [true, true, false, false], // aaww
    DIAMOND: [true, false, false, true], // awwa
    CLUB: [false, false, false, false], // wwww
};
const BOTTOM_AAAA_REPLACEMENT_PATTERN = [true, false, false, true]; // awwa
const SUIT_BOTTOM_AAAA_RUN_INDEX = {
    DIAMOND: 0,
    CLUB: 1,
    HEART: 2,
    SPADE: 3,
};
const BOTTOM_VALUE_BINARY_WEIGHTS = [8, 4, 2, 1];
const RANK_TO_VALUE = {
    A: 1,
    "2": 2,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
    "7": 7,
    "8": 8,
    "9": 9,
    "10": 10,
    J: 11,
    Q: 12,
    K: 13,
};
const CUSTOM_PATTERN_DIR = "customMazePatterns";
const VALUE_PATTERN_FILES = {
    A: "A.png",
    "2": "2.png",
    "3": "3.png",
    "4": "4.png",
    "5": "5.png",
    "6": "6.png",
    "7": "7.png",
    "8": "8.png",
    "9": "9.png",
    "10": "10.png",
    J: "J.png",
    Q: "Q.png",
    K: "K.png",
    JOKER: "JokerValue.png",
};
const SUIT_PATTERN_FILES = {
    JOKER: "Joker.png",
    CLUB: "Clubs.png",
    DIAMOND: "Diamonds.png",
    HEART: "Hearts.png",
    SPADE: "Spades.png",
};
const STACK_TENS_PATTERN_FILES = {
    0: "stack00.png",
    1: "stack10.png",
    2: "stack20.png",
    3: "stack30.png",
    4: "stack40.png",
    5: "stack50.png",
};
const STACK_ONES_PATTERN_FILES = {
    0: "stack002.png",
    1: "stack01.png",
    2: "stack02.png",
    3: "stack03.png",
    4: "stack04.png",
    5: "stack05.png",
    6: "stack06.png",
    7: "stack07.png",
    8: "stack08.png",
    9: "stack09.png",
};
const STACK_DEFINITIONS = {
    Mnemonica: [
        "4C", "2H", "7D", "3C", "4H", "6D", "AS", "5H", "9S", "2S", "QH", "3D", "QC",
        "8H", "6S", "5S", "9H", "KC", "2D", "JH", "3S", "8S", "6H", "10C", "5D", "KD",
        "2C", "3H", "8D", "5C", "KS", "JD", "8C", "10S", "KH", "JC", "7S", "10H", "AD",
        "4S", "7H", "4D", "AC", "9C", "JS", "QD", "7C", "QS", "10D", "6C", "AH", "9D",
    ],
};
const STACK_SUIT_TOKENS = {
    C: "CLUB",
    D: "DIAMOND",
    H: "HEART",
    S: "SPADE",
};

function buildEdgeTilesAndGaps(segments) {
    const tiles = [];
    const airGaps = [];

    for (const segment of segments) {
        const isAir = segment[0] === "a";
        const start = tiles.length;
        for (let i = 0; i < segment.length; i += 1) tiles.push(isAir);
        if (isAir) airGaps.push({ start, length: segment.length });
    }

    return { tiles, airGaps };
}

function collectRunStartsByToken(segments, token) {
    const starts = [];
    let cursor = 0;

    for (const segment of segments) {
        if (segment === token) starts.push(cursor);
        cursor += segment.length;
    }

    return starts;
}

const SIDE_EDGE_LAYOUT = buildEdgeTilesAndGaps(SIDE_EDGE_RUN_SEGMENTS);
const TOP_BOTTOM_EDGE_LAYOUT = buildEdgeTilesAndGaps(TOP_BOTTOM_EDGE_RUN_SEGMENTS);
const TOP_BOTTOM_AAAA_RUN_STARTS = collectRunStartsByToken(TOP_BOTTOM_EDGE_RUN_SEGMENTS, "aaaa");

function stackTokenToFaceFile(token) {
    const match = /^(10|[2-9AJQK])([CDHS])$/i.exec(token.trim());
    if (!match) return null;

    const rank = match[1].toUpperCase();
    const suit = STACK_SUIT_TOKENS[match[2].toUpperCase()];
    if (!suit) return null;
    return `${suit}-${rank}.svg`;
}

function buildStackPositionLookup(stackName) {
    const order = STACK_DEFINITIONS[stackName];
    const lookup = new Map();
    if (!Array.isArray(order)) return lookup;

    for (let index = 0; index < order.length; index += 1) {
        const token = order[index];
        const faceFile = stackTokenToFaceFile(token);
        if (!faceFile) {
            console.warn(`Ignoring invalid stack token: ${token}`);
            continue;
        }
        if (lookup.has(faceFile)) {
            console.warn(`Duplicate stack token for ${faceFile}; keeping latest position.`);
        }
        lookup.set(faceFile, index + 1);
    }

    return lookup;
}

const STACK_POSITION_LOOKUP = StackPositions ? buildStackPositionLookup(StackName) : new Map();

const customValueMasks = new Map();
const customSuitMasks = new Map();
const customStackTensMasks = new Map();
const customStackOnesMasks = new Map();
let hasCustomPatterns = false;
let hasStackPositionPatterns = false;


function seededRand(seed) {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
}

function jitterFromSeed(seed, valueRange) {
    const value = Math.sin(seed * 999.91 + 0.73) * 10000;
    const normalized = value - Math.floor(value);
    return (normalized * 2 - 1) * valueRange;
}

function createGrid(cols, rows, fillValue) {
    return Array.from({ length: rows }, () => Array(cols).fill(fillValue));
}

function shuffleInPlace(values, seed) {
    for (let index = values.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(seededRand(seed + index * 0.37) * (index + 1));
        [values[index], values[swapIndex]] = [values[swapIndex], values[index]];
    }
}

function decodePatternMask(imageData, width, height) {
    const mask = Array.from({ length: height }, () => Array(width).fill(null));
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const index = (y * width + x) * 4;
            const r = imageData[index];
            const g = imageData[index + 1];
            const b = imageData[index + 2];
            const a = imageData[index + 3];

            // Transparent pixels do not override the base maze.
            if (a < 16) continue;

            const luminance = (r + g + b) / 3;
            // true = air, false = wall.
            mask[y][x] = luminance >= 128;
        }
    }
    return mask;
}

function loadPatternMask(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                ctx.drawImage(image, 0, 0);
                const { data } = ctx.getImageData(0, 0, image.width, image.height);
                resolve(decodePatternMask(data, image.width, image.height));
            } catch (error) {
                reject(error);
            }
        };
        image.onerror = () => reject(new Error(`Failed to load ${src}`));
        image.src = typeof patterns !== "undefined" && patterns[src.split("/").pop()] || src;
    });
}

async function loadCustomPatternAssets() {
    const valueEntries = Object.entries(VALUE_PATTERN_FILES);
    const suitEntries = Object.entries(SUIT_PATTERN_FILES);

    await Promise.all(
        valueEntries.map(async ([rank, filename]) => {
            try {
                const mask = await loadPatternMask(`${CUSTOM_PATTERN_DIR}/${filename}`);
                customValueMasks.set(rank, mask);
            } catch (error) {
                console.warn(error);
            }
        })
    );

    await Promise.all(
        suitEntries.map(async ([suit, filename]) => {
            try {
                const mask = await loadPatternMask(`${CUSTOM_PATTERN_DIR}/${filename}`);
                customSuitMasks.set(suit, mask);
            } catch (error) {
                console.warn(error);
            }
        })
    );

    hasCustomPatterns = customValueMasks.size === Object.keys(VALUE_PATTERN_FILES).length && customSuitMasks.size === Object.keys(SUIT_PATTERN_FILES).length;

    if (!StackPositions) {
        hasStackPositionPatterns = false;
        return;
    }

    await Promise.all(
        Object.entries(STACK_TENS_PATTERN_FILES).map(async ([digit, filename]) => {
            try {
                const mask = await loadPatternMask(`${CUSTOM_PATTERN_DIR}/${filename}`);
                customStackTensMasks.set(Number(digit), mask);
            } catch (error) {
                console.warn(error);
            }
        })
    );

    await Promise.all(
        Object.entries(STACK_ONES_PATTERN_FILES).map(async ([digit, filename]) => {
            try {
                const mask = await loadPatternMask(`${CUSTOM_PATTERN_DIR}/${filename}`);
                customStackOnesMasks.set(Number(digit), mask);
            } catch (error) {
                console.warn(error);
            }
        })
    );

    hasStackPositionPatterns =
        customStackTensMasks.size === Object.keys(STACK_TENS_PATTERN_FILES).length &&
        customStackOnesMasks.size === Object.keys(STACK_ONES_PATTERN_FILES).length;
}

function applyMaskToMaze(maze, mask) {
    const rows = Math.min(MAZE_ROWS, mask.length);
    const cols = rows > 0 ? Math.min(MAZE_COLS, mask[0].length) : 0;

    for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
            const value = mask[row][col];
            if (value === null) continue;
            maze[row][col] = value;
        }
    }
}

function applyCustomCardPatterns(maze, card) {
    const valueMask = customValueMasks.get(card.rank);
    const suitMask = customSuitMasks.get(card.suit);
    if (!valueMask || !suitMask) return false;

    // Required order: value first, then suit.
    applyMaskToMaze(maze, valueMask);
    applyMaskToMaze(maze, suitMask);
    return true;
}

function applyStackPositionPatterns(maze, faceFile) {
    if (!StackPositions || !hasStackPositionPatterns) return false;

    const stackPosition = STACK_POSITION_LOOKUP.get(faceFile);
    if (!Number.isInteger(stackPosition) || stackPosition < 1) return false;

    const tensDigit = Math.floor(stackPosition / 10);
    const onesDigit = stackPosition % 10;
    const tensMask = customStackTensMasks.get(tensDigit);
    const onesMask = customStackOnesMasks.get(onesDigit);
    if (!tensMask || !onesMask) return false;

    applyMaskToMaze(maze, tensMask);
    applyMaskToMaze(maze, onesMask);
    return true;
}

function buildDenseMaze() {
    const passages = createGrid(MAZE_COLS, MAZE_ROWS, false);
    const visited = createGrid(MAZE_COLS, MAZE_ROWS, false);
    const stack = [[1, 1]];
    visited[1][1] = true;
    passages[1][1] = true;

    while (stack.length > 0) {
        const [col, row] = stack[stack.length - 1];
        const neighbors = [];
        const steps = [
            [2, 0],
            [-2, 0],
            [0, 2],
            [0, -2],
        ];

        for (const [dCol, dRow] of steps) {
            const nextCol = col + dCol;
            const nextRow = row + dRow;
            if (nextCol <= 0 || nextCol >= MAZE_COLS - 1 || nextRow <= 0 || nextRow >= MAZE_ROWS - 1) continue;
            if (visited[nextRow][nextCol]) continue;
            const score = seededRand(MAZE_SEED * 1009 + nextRow * 37 + nextCol * 53 + col * 11 + row * 13);
            neighbors.push({ nextCol, nextRow, betweenCol: col + dCol / 2, betweenRow: row + dRow / 2, score });
        }

        if (neighbors.length === 0) {
            stack.pop();
            continue;
        }

        shuffleInPlace(neighbors, col * 19 + row * 23 + stack.length * 7);
        neighbors.sort((a, b) => a.score - b.score);
        const chosen = neighbors[0];

        passages[chosen.betweenRow][chosen.betweenCol] = true;
        passages[chosen.nextRow][chosen.nextCol] = true;
        visited[chosen.nextRow][chosen.nextCol] = true;
        stack.push([chosen.nextCol, chosen.nextRow]);
    }

    function passageNeighbors(col, row) {
        let count = 0;
        if (passages[row - 1][col]) count += 1;
        if (passages[row + 1][col]) count += 1;
        if (passages[row][col - 1]) count += 1;
        if (passages[row][col + 1]) count += 1;
        return count;
    }

    function traceBranch(col, row) {
        const branch = [[col, row]];
        let currentCol = col;
        let currentRow = row;
        let previousCol = null;
        let previousRow = null;

        while (true) {
            const neighbors = [];
            const directions = [
                [0, -1],
                [1, 0],
                [0, 1],
                [-1, 0],
            ];

            for (const [dCol, dRow] of directions) {
                const nextCol = currentCol + dCol;
                const nextRow = currentRow + dRow;
                if (nextCol < 0 || nextCol >= MAZE_COLS || nextRow < 0 || nextRow >= MAZE_ROWS) continue;
                if (!passages[nextRow][nextCol]) continue;
                if (previousCol === nextCol && previousRow === nextRow) continue;
                neighbors.push([nextCol, nextRow]);
            }

            if (neighbors.length !== 1) break;
            previousCol = currentCol;
            previousRow = currentRow;
            [currentCol, currentRow] = neighbors[0];
            branch.push([currentCol, currentRow]);
        }

        return branch;
    }

    let changed = true;
    let safety = 0;
    while (changed && safety < 32) {
        changed = false;
        safety += 1;

        for (let row = 1; row < MAZE_ROWS - 1; row += 1) {
            for (let col = 1; col < MAZE_COLS - 1; col += 1) {
                if (!passages[row][col]) continue;
                const neighbors = passageNeighbors(col, row);
                if (neighbors !== 1) continue;

                const branch = traceBranch(col, row);
                if (branch.length < 5) {
                    for (const [branchCol, branchRow] of branch) {
                        passages[branchRow][branchCol] = false;
                    }
                    changed = true;
                }
            }
        }
    }

    // Border air exception: open the outer ring after pruning so the maze reaches the edge.
    for (let row = 0; row < MAZE_ROWS; row += 1) {
        passages[row][0] = true;
        passages[row][MAZE_COLS - 1] = true;
    }
    for (let col = 0; col < MAZE_COLS; col += 1) {
        passages[0][col] = true;
        passages[MAZE_ROWS - 1][col] = true;
    }

    function breakAirRooms() {
        let changed = false;
        for (let row = 0; row < MAZE_ROWS - 1; row += 1) {
            for (let col = 0; col < MAZE_COLS - 1; col += 1) {
                if (!(passages[row][col] && passages[row][col + 1] && passages[row + 1][col] && passages[row + 1][col + 1])) {
                    continue;
                }

                const candidates = [
                    [col, row],
                    [col + 1, row],
                    [col, row + 1],
                    [col + 1, row + 1],
                ].filter(([cCol, cRow]) => cCol > 0 && cCol < MAZE_COLS - 1 && cRow > 0 && cRow < MAZE_ROWS - 1);

                if (candidates.length === 0) continue;

                let best = candidates[0];
                let bestNeighbors = Infinity;
                for (const [cCol, cRow] of candidates) {
                    const neighbors = passageNeighbors(cCol, cRow);
                    if (neighbors < bestNeighbors) {
                        best = [cCol, cRow];
                        bestNeighbors = neighbors;
                    }
                }

                passages[best[1]][best[0]] = false;
                changed = true;
            }
        }
        return changed;
    }

    function breakWallBlocks() {
        let changed = false;
        for (let row = 1; row < MAZE_ROWS - 2; row += 1) {
            for (let col = 1; col < MAZE_COLS - 2; col += 1) {
                if (passages[row][col] || passages[row][col + 1] || passages[row + 1][col] || passages[row + 1][col + 1]) {
                    continue;
                }

                const candidates = [
                    [col, row],
                    [col + 1, row],
                    [col, row + 1],
                    [col + 1, row + 1],
                ];

                let best = candidates[0];
                let bestScore = -1;
                for (const [cCol, cRow] of candidates) {
                    let airAround = 0;
                    if (passages[cRow - 1][cCol]) airAround += 1;
                    if (passages[cRow + 1][cCol]) airAround += 1;
                    if (passages[cRow][cCol - 1]) airAround += 1;
                    if (passages[cRow][cCol + 1]) airAround += 1;
                    const score = airAround * 10 + seededRand(MAZE_SEED * 41 + cCol * 31 + cRow * 17);
                    if (score > bestScore) {
                        bestScore = score;
                        best = [cCol, cRow];
                    }
                }

                passages[best[1]][best[0]] = true;
                changed = true;
            }
        }
        return changed;
    }

    let normalizeChanged = true;
    let normalizeSafety = 0;
    while (normalizeChanged && normalizeSafety < 24) {
        normalizeChanged = false;
        normalizeSafety += 1;
        if (breakAirRooms()) normalizeChanged = true;
        if (breakWallBlocks()) normalizeChanged = true;
    }

    // Keep border as air after normalization.
    for (let row = 0; row < MAZE_ROWS; row += 1) {
        passages[row][0] = true;
        passages[row][MAZE_COLS - 1] = true;
    }
    for (let col = 0; col < MAZE_COLS; col += 1) {
        passages[0][col] = true;
        passages[MAZE_ROWS - 1][col] = true;
    }

    // Final interior-only cleanup: remove any remaining 2x2 air pockets.
    let finalChanged = true;
    let finalSafety = 0;
    while (finalChanged && finalSafety < 24) {
        finalChanged = false;
        finalSafety += 1;

        for (let row = 1; row < MAZE_ROWS - 2; row += 1) {
            for (let col = 1; col < MAZE_COLS - 2; col += 1) {
                if (!(passages[row][col] && passages[row][col + 1] && passages[row + 1][col] && passages[row + 1][col + 1])) {
                    continue;
                }

                const candidates = [
                    [col, row],
                    [col + 1, row],
                    [col, row + 1],
                    [col + 1, row + 1],
                ];

                let best = candidates[0];
                let bestNeighbors = Infinity;
                for (const [cCol, cRow] of candidates) {
                    const neighbors = passageNeighbors(cCol, cRow);
                    if (neighbors < bestNeighbors) {
                        best = [cCol, cRow];
                        bestNeighbors = neighbors;
                    }
                }

                passages[best[1]][best[0]] = false;
                finalChanged = true;
            }
        }
    }

    // Strict interior normalization: forbid 2x2 air and 2x2 wall blocks.
    let strictChanged = true;
    let strictSafety = 0;
    while (strictChanged && strictSafety < 36) {
        strictChanged = false;
        strictSafety += 1;

        for (let row = 1; row < MAZE_ROWS - 2; row += 1) {
            for (let col = 1; col < MAZE_COLS - 2; col += 1) {
                const a = passages[row][col];
                const b = passages[row][col + 1];
                const c = passages[row + 1][col];
                const d = passages[row + 1][col + 1];

                // 2x2 air block -> close one tile.
                if (a && b && c && d) {
                    const candidates = [
                        [col, row],
                        [col + 1, row],
                        [col, row + 1],
                        [col + 1, row + 1],
                    ];
                    let best = candidates[0];
                    let bestNeighbors = Infinity;
                    for (const [cCol, cRow] of candidates) {
                        const neighbors = passageNeighbors(cCol, cRow);
                        if (neighbors < bestNeighbors) {
                            best = [cCol, cRow];
                            bestNeighbors = neighbors;
                        }
                    }
                    passages[best[1]][best[0]] = false;
                    strictChanged = true;
                    continue;
                }

                // 2x2 wall block -> open one tile.
                if (!a && !b && !c && !d) {
                    const candidates = [
                        [col, row],
                        [col + 1, row],
                        [col, row + 1],
                        [col + 1, row + 1],
                    ];
                    let best = candidates[0];
                    let bestScore = -1;
                    for (const [cCol, cRow] of candidates) {
                        const score = passageNeighbors(cCol, cRow) * 10 + seededRand(MAZE_SEED * 59 + cCol * 17 + cRow * 29);
                        if (score > bestScore) {
                            best = [cCol, cRow];
                            bestScore = score;
                        }
                    }
                    passages[best[1]][best[0]] = true;
                    strictChanged = true;
                }
            }
        }
    }

    // Reapply border-air exception after strict interior normalization.
    for (let row = 0; row < MAZE_ROWS; row += 1) {
        passages[row][0] = true;
        passages[row][MAZE_COLS - 1] = true;
    }
    for (let col = 0; col < MAZE_COLS; col += 1) {
        passages[0][col] = true;
        passages[MAZE_ROWS - 1][col] = true;
    }

    function openBorderAir() {
        for (let row = 0; row < MAZE_ROWS; row += 1) {
            passages[row][0] = true;
            passages[row][MAZE_COLS - 1] = true;
        }
        for (let col = 0; col < MAZE_COLS; col += 1) {
            passages[0][col] = true;
            passages[MAZE_ROWS - 1][col] = true;
        }
    }

    function applySideColumnPattern() {
        const leftRightLength = Math.min(MAZE_ROWS, SIDE_EDGE_LAYOUT.tiles.length);
        const topBottomLength = Math.min(MAZE_COLS, TOP_BOTTOM_EDGE_LAYOUT.tiles.length);

        // Left edge runs from top; right edge is written at mirrored rows.
        for (let row = 0; row < leftRightLength; row += 1) {
            const value = SIDE_EDGE_LAYOUT.tiles[row];
            passages[row][0] = value;
            passages[MAZE_ROWS - 1 - row][MAZE_COLS - 1] = value;
        }

        // Top edge runs from left; bottom edge is written at mirrored columns.
        for (let col = 0; col < topBottomLength; col += 1) {
            const value = TOP_BOTTOM_EDGE_LAYOUT.tiles[col];
            passages[0][col] = value;
            passages[MAZE_ROWS - 1][MAZE_COLS - 1 - col] = value;
        }
    }

    function applyRotationalSymmetry() {
        for (let row = 0; row < MAZE_ROWS; row += 1) {
            for (let col = 0; col < MAZE_COLS; col += 1) {
                const mirrorRow = MAZE_ROWS - 1 - row;
                const mirrorCol = MAZE_COLS - 1 - col;
                if (row > mirrorRow || (row === mirrorRow && col > mirrorCol)) continue;

                const a = passages[row][col];
                const b = passages[mirrorRow][mirrorCol];
                const useA = seededRand(MAZE_SEED * 73 + row * 97 + col * 131) > 0.5;
                const value = useA ? a : b;
                passages[row][col] = value;
                passages[mirrorRow][mirrorCol] = value;
            }
        }
    }

    function isInterior(col, row) {
        return col > 0 && col < MAZE_COLS - 1 && row > 0 && row < MAZE_ROWS - 1;
    }

    function setSymmetricPair(col, row, value) {
        const mirrorCol = MAZE_COLS - 1 - col;
        const mirrorRow = MAZE_ROWS - 1 - row;
        if (!isInterior(col, row) || !isInterior(mirrorCol, mirrorRow)) return false;
        passages[row][col] = value;
        passages[mirrorRow][mirrorCol] = value;
        return true;
    }

    function isIsolated(col, row) {
        const current = passages[row][col];
        return (
            passages[row - 1][col] !== current &&
            passages[row + 1][col] !== current &&
            passages[row][col - 1] !== current &&
            passages[row][col + 1] !== current
        );
    }

    function sameNeighborCount(col, row, value) {
        let count = 0;
        if (passages[row - 1][col] === value) count += 1;
        if (passages[row + 1][col] === value) count += 1;
        if (passages[row][col - 1] === value) count += 1;
        if (passages[row][col + 1] === value) count += 1;
        return count;
    }

    applyRotationalSymmetry();
    openBorderAir();

    function countViolations() {
        let interior2x2Wall = 0;
        let interior2x2Air = 0;
        let isolatedWall = 0;
        let isolatedAir = 0;

        for (let row = 1; row < MAZE_ROWS - 2; row += 1) {
            for (let col = 1; col < MAZE_COLS - 2; col += 1) {
                const a = passages[row][col];
                const b = passages[row][col + 1];
                const c = passages[row + 1][col];
                const d = passages[row + 1][col + 1];
                if (a && b && c && d) interior2x2Air += 1;
                if (!a && !b && !c && !d) interior2x2Wall += 1;
            }
        }

        for (let row = 1; row < MAZE_ROWS - 1; row += 1) {
            for (let col = 1; col < MAZE_COLS - 1; col += 1) {
                const current = passages[row][col];
                const up = passages[row - 1][col];
                const down = passages[row + 1][col];
                const left = passages[row][col - 1];
                const right = passages[row][col + 1];
                if (current && !up && !down && !left && !right) isolatedAir += 1;
                if (!current && up && down && left && right) isolatedWall += 1;
            }
        }

        return {
            interior2x2Wall,
            interior2x2Air,
            isolatedWall,
            isolatedAir,
            total: interior2x2Wall + interior2x2Air + isolatedWall + isolatedAir,
        };
    }

    function canonicalPair(col, row) {
        const mirrorCol = MAZE_COLS - 1 - col;
        const mirrorRow = MAZE_ROWS - 1 - row;
        return !(row > mirrorRow || (row === mirrorRow && col > mirrorCol));
    }

    function flipSymmetricPair(col, row) {
        const mirrorCol = MAZE_COLS - 1 - col;
        const mirrorRow = MAZE_ROWS - 1 - row;
        if (!isInterior(col, row) || !isInterior(mirrorCol, mirrorRow)) return null;

        const oldA = passages[row][col];
        const oldB = passages[mirrorRow][mirrorCol];
        const newValue = !oldA;
        passages[row][col] = newValue;
        passages[mirrorRow][mirrorCol] = newValue;
        return { oldA, oldB, mirrorCol, mirrorRow };
    }

    function restoreSymmetricPair(col, row, snapshot) {
        passages[row][col] = snapshot.oldA;
        passages[snapshot.mirrorRow][snapshot.mirrorCol] = snapshot.oldB;
    }

    function runStrictRepair(maxPasses) {
        let current = countViolations();

        for (let pass = 0; pass < maxPasses && current.total > 0; pass += 1) {
            let improved = false;

            for (let row = 1; row < MAZE_ROWS - 1; row += 1) {
                for (let col = 1; col < MAZE_COLS - 1; col += 1) {
                    if (!canonicalPair(col, row)) continue;

                    const snapshot = flipSymmetricPair(col, row);
                    if (!snapshot) continue;

                    const next = countViolations();
                    if (next.total < current.total) {
                        current = next;
                        improved = true;
                    } else {
                        restoreSymmetricPair(col, row, snapshot);
                    }
                }
            }

            if (!improved) break;
        }
    }

    runStrictRepair(80);
    applyRotationalSymmetry();
    openBorderAir();
    applySideColumnPattern();

    return passages;
}

const SHARED_MAZE = buildDenseMaze();
const CARD_BACK_CACHE = new Map();

function cloneMaze(maze) {
    return maze.map((row) => row.slice());
}

function parseCard(faceFile) {
    const match = /^(CLUB|DIAMOND|HEART|SPADE)-([A2-9]|10|J|Q|K)\.svg$/.exec(faceFile);
    if (!match) return null;
    return { suit: match[1], rank: match[2] };
}

function applyCardEdgeEncoding(maze, faceFile) {
    const card = parseCard(faceFile);
    if (!card) return;

    const rankValue = RANK_TO_VALUE[card.rank];
    if (!rankValue) return;

    // First air gap is ignored; rank 1 (Ace) maps to the second air gap.
    const targetGap = SIDE_EDGE_LAYOUT.airGaps[rankValue];
    if (!targetGap || targetGap.length !== 4) return;

    const suitPattern = SUIT_EDGE_PATTERNS[card.suit];
    if (!suitPattern) return;

    for (let i = 0; i < 4; i += 1) {
        const leftRow = targetGap.start + i;
        const rightRow = MAZE_ROWS - 1 - leftRow;
        if (leftRow < 0 || leftRow >= MAZE_ROWS || rightRow < 0 || rightRow >= MAZE_ROWS) continue;

        // Left edge uses suit pattern in top-to-bottom order.
        const leftValue = suitPattern[i];
        maze[leftRow][0] = leftValue;

        // Right edge uses vertically flipped marking to preserve 180-degree back equivalence.
        const rightValue = suitPattern[i];
        maze[rightRow][MAZE_COLS - 1] = rightValue;

        // Prevent edge markings from creating 2-tile-thick border walls.
        if (!leftValue) maze[leftRow][1] = true;
        if (!rightValue) maze[rightRow][MAZE_COLS - 2] = true;
    }
}

function applyBottomEdgeSuitAaaaReplacements(maze, faceFile) {
    const card = parseCard(faceFile);
    if (!card) return;

    const suitRunIndex = SUIT_BOTTOM_AAAA_RUN_INDEX[card.suit];
    const runIndexes = [suitRunIndex, 4];

    for (const runIndex of runIndexes) {
        applyBottomEdgeRunPattern(maze, runIndex, BOTTOM_AAAA_REPLACEMENT_PATTERN);
    }
}

function applyBottomEdgeRunPattern(maze, runIndex, pattern) {
    if (!Number.isInteger(runIndex) || runIndex < 0) return;
    const runStart = TOP_BOTTOM_AAAA_RUN_STARTS[runIndex];
    if (!Number.isInteger(runStart)) return;

    for (let i = 0; i < pattern.length; i += 1) {
        const logicalCol = runStart + i;
        if (logicalCol < 0 || logicalCol >= MAZE_COLS) continue;

        // Bottom edge uses mirrored logical columns in this layout.
        const bottomCol = MAZE_COLS - 1 - logicalCol;
        const value = pattern[i];
        maze[MAZE_ROWS - 1][bottomCol] = value;

        // Avoid creating double-thick wall borders on replacement wall slots.
        if (!value) maze[MAZE_ROWS - 2][bottomCol] = true;
    }
}

function applyBottomEdgeValueBinaryReplacements(maze, faceFile) {
    const card = parseCard(faceFile);
    if (!card) return;

    const rankValue = RANK_TO_VALUE[card.rank];
    if (!Number.isInteger(rankValue)) return;

    const runCount = TOP_BOTTOM_AAAA_RUN_STARTS.length;
    if (runCount < BOTTOM_VALUE_BINARY_WEIGHTS.length) return;

    const firstBinaryRunIndex = runCount - BOTTOM_VALUE_BINARY_WEIGHTS.length;

    // Last four aaaa runs are 8,4,2,1 bits.
    for (let i = 0; i < BOTTOM_VALUE_BINARY_WEIGHTS.length; i += 1) {
        const weight = BOTTOM_VALUE_BINARY_WEIGHTS[i];
        const runIndex = firstBinaryRunIndex + i;
        if ((rankValue & weight) !== 0) {
            applyBottomEdgeRunPattern(maze, runIndex, BOTTOM_AAAA_REPLACEMENT_PATTERN);
        }
    }
}

function enforceCardRotationalSymmetry(maze) {
    for (let row = 0; row < MAZE_ROWS; row += 1) {
        for (let col = 0; col < MAZE_COLS; col += 1) {
            const mirrorRow = MAZE_ROWS - 1 - row;
            const mirrorCol = MAZE_COLS - 1 - col;
            if (row > mirrorRow || (row === mirrorRow && col > mirrorCol)) continue;

            const value = maze[row][col];
            maze[row][col] = value;
            maze[mirrorRow][mirrorCol] = value;
        }
    }
}

function getMazeForCard(faceFile) {
    if (CARD_BACK_CACHE.has(faceFile)) return CARD_BACK_CACHE.get(faceFile);
    const maze = cloneMaze(SHARED_MAZE);

    const card = /^JOKER-[12]\.svg$/.test(faceFile)
        ? { rank: "JOKER", suit: "JOKER" } : parseCard(faceFile);
    if (card && hasCustomPatterns) {
        applyCustomCardPatterns(maze, card);
    }
    applyStackPositionPatterns(maze, faceFile);

    // Keep hidden edge encoding active regardless of custom interior overlays.
    applyCardEdgeEncoding(maze, faceFile);
    applyBottomEdgeSuitAaaaReplacements(maze, faceFile);
    applyBottomEdgeValueBinaryReplacements(maze, faceFile);

    CARD_BACK_CACHE.set(faceFile, maze);
    return maze;
}

// Visual settings only: never modify the maze or its encoding masks.
const MAZE_STROKE_SETTINGS = {
    mosaicSize: 3.6,
    mosaicSeamWidth: 0.10,
    hedgeTop: "#285a39",
    hedgeLeaf: "#80a65c",
    hedgeCrease: "#214b30",
    hedgeLobeSpacing: 0.65,
    hedgeLobeRadius: 0.57,
};
let mazeStrokeStyle = "solid";
let mazeRenderId = 0;

// Pale, low-contrast soil marks keep the darker hedge silhouette legible.
function renderHedgeGround(id) {
    const grains = [];
    for (let i = 0; i < 65; i += 1) {
        const x = seededRand(MAZE_SEED + i * 17) * 12;
        const y = seededRand(MAZE_SEED + i * 29 + 3) * 12;
        const r = 0.025 + seededRand(i * 13 + 5) * 0.045;
        grains.push(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
    }
    return `<defs>
        <pattern id="${id}-soil" width="12" height="12" patternUnits="userSpaceOnUse">

            <g fill="#ac936b" opacity="0.32">${grains.join("")}</g>
            <g fill="none" stroke="#c1aa82" stroke-width="0.055" stroke-linecap="round" opacity="0.45">
                <path d="M 1.1 2.2 q .22 -.13 .45 0 M 6.8 8.4 q .2 .12 .42 -.03 M 9.3 3.4 l .23 -.05 M 3.4 10.2 l .18 .08"/>
            </g>
            <g fill="#fff7e4" opacity="0.65"><ellipse cx="4.2" cy="5.7" rx=".13" ry=".07"/><ellipse cx="10.3" cy="10.6" rx=".1" ry=".06"/></g>
        </pattern>
        <clipPath id="${id}-ground-half"><rect width="${MAZE_COLS}" height="${MAZE_ROWS / 2}"/></clipPath>
    </defs>
    <g clip-path="url(#${id}-ground-half)"><rect width="${MAZE_COLS}" height="${MAZE_ROWS}" fill="url(#${id}-soil)"/></g>
    <g transform="rotate(180 ${MAZE_COLS / 2} ${MAZE_ROWS / 2})"><g clip-path="url(#${id}-ground-half)"><rect width="${MAZE_COLS}" height="${MAZE_ROWS}" fill="url(#${id}-soil)"/></g></g>`;
}

// Small garden accents are placed only on open ground, well inside the card.
function renderGardenDetails(maze) {
    const details = [];
    let butterflies = 0;
    for (let row = 4; row < MAZE_ROWS / 2; row += 1) {
        for (let col = 4; col < MAZE_COLS - 4; col += 1) {
            const mirrorRow = MAZE_ROWS - 1 - row, mirrorCol = MAZE_COLS - 1 - col;
            if (!maze[row][col] || !maze[mirrorRow][mirrorCol]) continue;
            const seed = MAZE_SEED + row * 179 + col * 83;
            if (seededRand(seed + 19) > 0.035) continue;
            const x = col + 0.5, y = row + 0.5;
            const kind = seededRand(seed + 23);
            let art;
            if (kind > 0.92 && butterflies < 3 && row > 12 && col > 10 && col < MAZE_COLS - 10) {
                butterflies += 1;
                art = `<path d="M 0 0 C -.4 -.5 -.47 .05 -.08 .12 C -.34 .4 -.04 .43 0 .13 C .04 .43 .34 .4 .08 .12 C .47 .05 .4 -.5 0 0" fill="#c79153"/><path d="M 0 -.12 L 0 .22" stroke="#634c39" stroke-width=".065" stroke-linecap="round"/>`;
            } else if (kind < 0.5) {
                art = `<path d="M -.24 .22 Q -.26 -.08 -.32 -.17 M -.05 .24 Q .02 -.07 -.07 -.3 M .14 .21 Q .15 -.02 .29 -.14" fill="none" stroke="#7c9254" stroke-width=".07" stroke-linecap="round"/>`;
            } else if (kind < 0.85) {
                art = `<path d="M -.25 .18 Q -.34 -.18 .08 -.23 Q .17 .04 -.25 .18 M .02 .2 Q .07 -.08 .31 -.04 Q .34 .19 .02 .2" fill="#9aaa68"/><path d="M -.21 .13 L .04 -.16" stroke="#677c45" stroke-width=".045"/>`;
            } else {
                art = `<path d="M -.18 .19 Q -.03 .04 .09 -.16" fill="none" stroke="#7d925a" stroke-width=".055"/><circle cx=".1" cy="-.16" r=".13" fill="#e0b458"/><circle cx="-.18" cy=".2" r=".08" fill="#e9c579"/>`;
            }
            details.push(`<g transform="translate(${x} ${y})">${art}</g>`);
        }
    }
    const art = details.join("");
    return `<g class="garden-details">${art}<g transform="rotate(180 ${MAZE_COLS / 2} ${MAZE_ROWS / 2})">${art}</g></g>`;
}

// Flat cartoon foliage: scalloped clumps plus sparse leaf and crease marks.
function renderHedgeLobes(paths, color) {
    const lobes = [];
    const leaves = [];
    const creases = [];
    const flowers = [];
    const seen = new Set();
    const addLobe = (x, y) => {
        if (x < -1 || y < -1 || x > MAZE_COLS + 1 || y > MAZE_ROWS + 1) return;
        const key = `${x.toFixed(3)},${y.toFixed(3)}`;
        if (seen.has(key)) return;
        seen.add(key);
        // Canonical coordinates keep matching lobes equal after a half turn.
        const mx = MAZE_COLS - x, my = MAZE_ROWS - y;
        const useMirror = y > my || (y === my && x > mx);
        const seed = Math.round((useMirror ? mx : x) * 100) * 17 + Math.round((useMirror ? my : y) * 100) * 31;
        // Sparse blossoms sit entirely within the hedge canopy, with a
        // smoothly increasing chance toward the center. Stable across redraws.
        const distance = Math.hypot((x - MAZE_COLS / 2) / (MAZE_COLS / 2), (y - MAZE_ROWS / 2) / (MAZE_ROWS / 2));
        const awayFromEdge = Math.min(x, y, MAZE_COLS - x, MAZE_ROWS - y) >= 4;
        const flowerChance = awayFromEdge ? 0.012 + 0.10 * Math.pow(Math.max(0, 1 - distance), 2) : 0;
        if (seededRand(seed + 211) < flowerChance) {
            const palette = ["#e99baa", "#fff0d5", "#b5a2d9", "#e6bd65"];
            const petalColor = palette[Math.floor(seededRand(seed + 223) * palette.length)];
            const angle = seededRand(seed + 227) * Math.PI * 2 + (useMirror ? Math.PI : 0);
            const flowerScale = 0.65 + seededRand(seed + 229) * 0.80;
            const petals = [];
            for (let petal = 0; petal < 5; petal += 1) {
                const theta = angle + petal * Math.PI * 2 / 5;
                petals.push(`<circle cx="${x + Math.cos(theta) * 0.22 * flowerScale}" cy="${y + Math.sin(theta) * 0.22 * flowerScale}" r="${0.17 * flowerScale}"/>`);
            }
            flowers.push(`<g class="hedge-flower" fill="${petalColor}">${petals.join("")}<circle cx="${x}" cy="${y}" r="${0.12 * flowerScale}" fill="#ad7833"/></g>`);
        }
        // Smooth, half-turn-symmetric variation makes clumps swell and taper.
        const fullness = (Math.cos((x - MAZE_COLS / 2) * 0.82) * Math.cos((y - MAZE_ROWS / 2) * 0.67) + 1) / 2;
        const radius = MAZE_STROKE_SETTINGS.hedgeLobeRadius - 0.05 + fullness * 0.16 + seededRand(seed) * 0.065;
        lobes.push(`M ${x-radius} ${y} a ${radius} ${radius} 0 1 0 ${2*radius} 0 a ${radius} ${radius} 0 1 0 ${-2*radius} 0 Z`);
        if (seededRand(seed + 41) > 0.40) {
            const angle = seededRand(seed + 53) * Math.PI * 2 + (useMirror ? Math.PI : 0);
            const point = (u, v) => `${(x + Math.cos(angle) * u - Math.sin(angle) * v).toFixed(3)} ${(y + Math.sin(angle) * u + Math.cos(angle) * v).toFixed(3)}`;
            leaves.push(`M ${point(-0.23, 0.02)} Q ${point(-0.15, -0.23)} ${point(0.13, -0.13)} Q ${point(0.07, 0.09)} ${point(-0.23, 0.02)} Z`);
            if (seededRand(seed + 59) > 0.60) {
                leaves.push(`M ${point(0.04, 0.17)} Q ${point(0.19, -0.03)} ${point(0.30, 0.09)} Q ${point(0.22, 0.27)} ${point(0.04, 0.17)} Z`);
            }
            creases.push(`M ${point(0.04, 0.22)} Q ${point(0.22, 0.24)} ${point(0.25, 0.06)}`);
        }
    };
    for (const path of paths) {
        const points = [...path.matchAll(/[ML]\s+(-?[\d.]+)\s+(-?[\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])]);
        for (let i = 1; i < points.length; i += 1) {
            let [a, b] = [points[i - 1], points[i]];
            if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) [a, b] = [b, a];
            const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const count = Math.max(1, Math.ceil(length / MAZE_STROKE_SETTINGS.hedgeLobeSpacing));
            for (let j = 0; j <= count; j += 1) addLobe(a[0] + (b[0] - a[0]) * j / count, a[1] + (b[1] - a[1]) * j / count);
        }
    }
    return `<g fill="${color}" stroke="none"><path d="${lobes.join(" ")}"/>
        <path fill="${MAZE_STROKE_SETTINGS.hedgeLeaf}" d="${leaves.join(" ")}"/>
        <path fill="none" stroke="${MAZE_STROKE_SETTINGS.hedgeCrease}" stroke-width="0.075" stroke-linecap="round" d="${creases.join(" ")}"/>${flowers.join("")}</g>`;
}

function renderMazeStrokeEffect(wallPaths, id, style) {
    const settings = MAZE_STROKE_SETTINGS;
    if (style === "diagonal") {
        const size = settings.mosaicSize;
        const tiles = [];
        const palette = [0.04,0.12,0.21,0.07,0.32].map(weight=>{
            const rgb = BACK_MAZE.slice(1).match(/../g).map(x=>parseInt(x,16));
            return "rgb("+rgb.map((x,i)=>Math.round(x*(1-weight)+[212,163,78][i]*weight)).join(",")+")";
        });
        // A shared, jittered lattice creates closed triangular mosaic tiles,
        // rather than disconnected cracks. The lower half repeats by rotation.
        const point = (row, col) => {
            const seed = MAZE_SEED + row * 131 + col * 97;
            return `${col * size + (seededRand(seed) - 0.5) * size * 0.65},${row * size + (seededRand(seed + 11) - 0.5) * size * 0.65}`;
        };
        for (let row = -1; row <= Math.ceil(MAZE_ROWS / 2 / size); row += 1) {
            for (let col = -1; col <= Math.ceil(MAZE_COLS / size); col += 1) {
                const a = point(row, col), b = point(row, col + 1);
                const c = point(row + 1, col), d = point(row + 1, col + 1);
                const seed = MAZE_SEED + row * 53 + col * 71;
                const triangles = seededRand(seed) > 0.5 ? [[a,b,c],[b,d,c]] : [[a,b,d],[a,d,c]];
                triangles.forEach((points, index) => {
                    const color = palette[Math.floor(seededRand(seed + index * 19 + 7) * palette.length)];
                    tiles.push(`<polygon points="${points.join(" ")}" fill="${color}"/>`);
                });
            }
        }
        const mosaic = `<g stroke="#bc9652" stroke-width="${settings.mosaicSeamWidth}" stroke-linejoin="miter">${tiles.join("")}</g>`;
        return `<defs><clipPath id="${id}-half"><rect width="${MAZE_COLS}" height="${MAZE_ROWS / 2}"/></clipPath></defs>
            <g clip-path="url(#${id}-half)">${mosaic}</g>
            <g transform="rotate(180 ${MAZE_COLS / 2} ${MAZE_ROWS / 2})"><g clip-path="url(#${id}-half)">${mosaic}</g></g>`;
    }
    return "";
}

function renderLabyrinthBack(mazeData, style = mazeStrokeStyle) {
    const topColor = BACK_MAZE;
    const adjacency = new Map();
    const isolatedDots = [];
    const wallPaths = [];
    const edgeBleedPaths = [];

    function key(row, col) {
        return `${row},${col}`;
    }

    function parseKey(nodeKey) {
        const [row, col] = nodeKey.split(",").map(Number);
        return { row, col };
    }

    function isWall(row, col) {
        return row >= 0 && row < MAZE_ROWS && col >= 0 && col < MAZE_COLS && !mazeData[row][col];
    }

    function addNode(row, col) {
        const nodeKey = key(row, col);
        if (!adjacency.has(nodeKey)) adjacency.set(nodeKey, new Set());
        return nodeKey;
    }

    function connect(aKey, bKey) {
        adjacency.get(aKey).add(bKey);
        adjacency.get(bKey).add(aKey);
    }

    function edgeKey(aKey, bKey) {
        return aKey < bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`;
    }

    // Build graph nodes/edges from 4-neighbor wall connectivity.
    for (let row = 0; row < MAZE_ROWS; row += 1) {
        for (let col = 0; col < MAZE_COLS; col += 1) {
            if (!isWall(row, col)) continue;

            const nodeKey = addNode(row, col);
            if (isWall(row, col + 1)) {
                const rightKey = addNode(row, col + 1);
                connect(nodeKey, rightKey);
            }
            if (isWall(row + 1, col)) {
                const downKey = addNode(row + 1, col);
                connect(nodeKey, downKey);
            }

            // Extend border walls outward so edge caps continue through the bleed region.
            // The distance is intentionally large enough to cover the export bleed margin,
            // even when the exact bleed amount is not tied directly to the maze geometry.
            const cx = col + 0.5;
            const cy = row + 0.5;
            if (row === 0) edgeBleedPaths.push(`<path d="M ${cx} ${cy} L ${cx} ${-EDGE_BLEED_EXTENSION}"/>`);
            if (row === MAZE_ROWS - 1) edgeBleedPaths.push(`<path d="M ${cx} ${cy} L ${cx} ${MAZE_ROWS + EDGE_BLEED_EXTENSION}"/>`);
            if (col === 0) edgeBleedPaths.push(`<path d="M ${cx} ${cy} L ${-EDGE_BLEED_EXTENSION} ${cy}"/>`);
            if (col === MAZE_COLS - 1) edgeBleedPaths.push(`<path d="M ${cx} ${cy} L ${MAZE_COLS + EDGE_BLEED_EXTENSION} ${cy}"/>`);
        }
    }

    const visitedEdges = new Set();

    function walkPath(startKey, nextKey) {
        const path = [startKey, nextKey];
        visitedEdges.add(edgeKey(startKey, nextKey));

        let prev = startKey;
        let current = nextKey;

        while (true) {
            const neighbors = [...adjacency.get(current)];
            const degree = neighbors.length;

            if (degree !== 2) break;

            const candidate = neighbors[0] === prev ? neighbors[1] : neighbors[0];
            const eKey = edgeKey(current, candidate);
            if (visitedEdges.has(eKey)) break;

            path.push(candidate);
            visitedEdges.add(eKey);
            prev = current;
            current = candidate;
        }

        return path;
    }

    // Start from non-degree-2 nodes so branches/junctions split naturally.
    for (const [nodeKey, neighborsSet] of adjacency.entries()) {
        const neighbors = [...neighborsSet];
        if (neighbors.length === 0) {
            const { row, col } = parseKey(nodeKey);
            isolatedDots.push(`<circle cx="${col + 0.5}" cy="${row + 0.5}" r="0.5" fill="${topColor}"/>`);
            continue;
        }

        if (neighbors.length === 2) continue;

        for (const neighborKey of neighbors) {
            const eKey = edgeKey(nodeKey, neighborKey);
            if (visitedEdges.has(eKey)) continue;
            const pathNodes = walkPath(nodeKey, neighborKey);
            const d = pathNodes
                .map((node, index) => {
                    const { row, col } = parseKey(node);
                    const cmd = index === 0 ? "M" : "L";
                    return `${cmd} ${col + 0.5} ${row + 0.5}`;
                })
                .join(" ");
            wallPaths.push(`<path d="${d}"/>`);
        }
    }

    // Handle closed loops (all nodes degree-2) that were not touched above.
    for (const [nodeKey, neighborsSet] of adjacency.entries()) {
        for (const neighborKey of neighborsSet) {
            const eKey = edgeKey(nodeKey, neighborKey);
            if (visitedEdges.has(eKey)) continue;
            const pathNodes = walkPath(nodeKey, neighborKey);
            const d = pathNodes
                .map((node, index) => {
                    const { row, col } = parseKey(node);
                    const cmd = index === 0 ? "M" : "L";
                    return `${cmd} ${col + 0.5} ${row + 0.5}`;
                })
                .join(" ");
            wallPaths.push(`<path d="${d}"/>`);
        }
    }

    const id = `maze-stroke-${++mazeRenderId}`;
    const allPaths = [...wallPaths, ...edgeBleedPaths];
    const hedgeLobes = style === "bevel" ? renderHedgeLobes(allPaths, topColor) : "";
    const effect = renderMazeStrokeEffect(allPaths, id, style);
    // Foliage extends naturally to the card edges, without a protected band.
    const decoration = style === "diagonal" ? `<defs>
        <mask id="${id}-walls" maskUnits="userSpaceOnUse" x="0" y="0" width="${MAZE_COLS}" height="${MAZE_ROWS}">
            <g fill="none" stroke="white" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">${allPaths.join("")}</g>
        </mask>
    </defs><g mask="url(#${id}-walls)">${effect}</g>` : "";

    return `
        <svg class="back-frame" viewBox="0 0 ${MAZE_COLS} ${MAZE_ROWS}" preserveAspectRatio="none" shape-rendering="geometricPrecision" aria-hidden="true">
            <rect x="0" y="0" width="${MAZE_COLS}" height="${MAZE_ROWS}" fill="${BACK_BG}"/>
            ${style === "bevel" ? renderHedgeGround(id) + renderGardenDetails(mazeData) : ""}
            <g fill="none" stroke="${topColor}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                ${wallPaths.join("")}
                ${edgeBleedPaths.join("")}
            </g>
            ${hedgeLobes}
            ${decoration}
            ${isolatedDots.join("")}
        </svg>
    `;
}

