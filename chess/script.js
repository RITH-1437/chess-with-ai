"use strict";

/**
 * Pure local chess AI engine and interactive game controller.
 * Provides Alpha-Beta search with Quiescence, Piece-Square Tables,
 * Opening Book, Transposition Table, and responsive UI management.
 */

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PIECE_SQUARE_TABLES = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 25, 25, 10, 5, 5],
    [0, 0, 0, 20, 20, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
  ],
  q: [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
  ],
  k: [
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-20, -30, -30, -40, -40, -30, -30, -20],
    [-10, -20, -20, -20, -20, -20, -20, -10],
    [20, 20, 0, 0, 0, 0, 20, 20],
    [20, 30, 10, 0, 0, 10, 30, 20],
  ],
  kEndgame: [
    [-50, -40, -30, -20, -20, -30, -40, -50],
    [-30, -20, -10, 0, 0, -10, -20, -30],
    [-30, -10, 20, 30, 30, 20, -10, -30],
    [-30, -10, 30, 40, 40, 30, -10, -30],
    [-30, -10, 30, 40, 40, 30, -10, -30],
    [-30, -10, 20, 30, 30, 20, -10, -30],
    [-30, -30, 0, 0, 0, 0, -30, -30],
    [-50, -30, -30, -30, -30, -30, -30, -50],
  ],
};

/**
 * Opening book keyed by the first 4 FEN fields (board, turn, castling, ep).
 * Covers Italian, Ruy Lopez, Sicilian, French, Caro-Kann, Queen's Gambit,
 * King's Indian, and Slav openings.
 */
const OPENING_BOOK = {
  // Initial position
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -": [
    { san: "e4", weight: 40, tags: ["tactical", "master"] },
    { san: "d4", weight: 35, tags: ["master"] },
    { san: "Nf3", weight: 15, tags: ["creative"] },
    { san: "c4", weight: 10, tags: ["creative"] },
  ],
  // Responses to 1.e4 -> Sicilian, Open Game, French, Caro-Kann
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3": [
    { san: "c5", weight: 32, tags: ["tactical", "creative"] },
    { san: "e5", weight: 32, tags: ["master"] },
    { san: "e6", weight: 18, tags: ["master"] },
    { san: "c6", weight: 18, tags: ["master", "creative"] },
  ],
  // 1.e4 e5 2.Nf3
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6": [
    { san: "Nf3", weight: 75, tags: ["master", "tactical"] },
    { san: "Bc4", weight: 15, tags: ["creative"] },
    { san: "Nc3", weight: 10, tags: ["creative"] },
  ],
  // 1.e4 e5 2.Nf3 -> Nc6
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -": [
    { san: "Nc6", weight: 80, tags: ["master"] },
    { san: "Nf6", weight: 20, tags: ["tactical", "creative"] },
  ],
  // 1.e4 e5 2.Nf3 Nc6 -> Ruy Lopez (Bb5) or Italian (Bc4)
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -": [
    { san: "Bb5", weight: 50, tags: ["master"] },
    { san: "Bc4", weight: 40, tags: ["tactical"] },
    { san: "d4", weight: 10, tags: ["creative"] },
  ],
  // Italian Game: 1.e4 e5 2.Nf3 Nc6 3.Bc4
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq -": [
    { san: "Bc5", weight: 55, tags: ["master"] },
    { san: "Nf6", weight: 45, tags: ["tactical"] },
  ],
  // Ruy Lopez: 1.e4 e5 2.Nf3 Nc6 3.Bb5
  "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq -": [
    { san: "a6", weight: 65, tags: ["master"] },
    { san: "Nf6", weight: 35, tags: ["tactical"] },
  ],
  // Ruy Lopez Morphy Defense: 3...a6 4.Ba4
  "r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq -": [
    { san: "Ba4", weight: 85, tags: ["master"] },
    { san: "Bxc6", weight: 15, tags: ["tactical"] },
  ],
  // Ruy Lopez: 4.Ba4 Nf6
  "r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq -": [
    { san: "Nf6", weight: 85, tags: ["master"] },
    { san: "d6", weight: 15, tags: ["creative"] },
  ],
  // Sicilian Defense: 1.e4 c5
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6": [
    { san: "Nf3", weight: 75, tags: ["master", "tactical"] },
    { san: "Nc3", weight: 15, tags: ["creative"] },
    { san: "c3", weight: 10, tags: ["master"] },
  ],
  // Sicilian 2.Nf3
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -": [
    { san: "d6", weight: 45, tags: ["master", "tactical"] },
    { san: "Nc6", weight: 35, tags: ["tactical"] },
    { san: "e6", weight: 20, tags: ["creative"] },
  ],
  // Sicilian 2...d6 3.d4
  "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -": [
    { san: "d4", weight: 85, tags: ["master", "tactical"] },
    { san: "Bb5+", weight: 15, tags: ["creative"] },
  ],
  // Sicilian 3.d4 cxd4
  "rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq d3": [
    { san: "cxd4", weight: 100, tags: ["master", "tactical"] },
  ],
  // French Defense: 1.e4 e6
  "rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -": [
    { san: "d4", weight: 90, tags: ["master"] },
    { san: "d3", weight: 10, tags: ["creative"] },
  ],
  // French 2.d4 d5
  "rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq d3": [
    { san: "d5", weight: 95, tags: ["master"] },
    { san: "c5", weight: 5, tags: ["creative"] },
  ],
  // French 2.d4 d5 3.Nc3/Nd2/e5
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6": [
    { san: "Nc3", weight: 45, tags: ["tactical"] },
    { san: "Nd2", weight: 35, tags: ["master"] },
    { san: "e5", weight: 20, tags: ["creative"] },
  ],
  // Caro-Kann Defense: 1.e4 c6
  "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -": [
    { san: "d4", weight: 90, tags: ["master"] },
    { san: "Nc3", weight: 10, tags: ["creative"] },
  ],
  // Caro-Kann 2.d4 d5
  "rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq d3": [
    { san: "d5", weight: 100, tags: ["master"] },
  ],
  // Caro-Kann 3.Nc3 / e5
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6": [
    { san: "Nc3", weight: 50, tags: ["master"] },
    { san: "e5", weight: 30, tags: ["tactical"] },
    { san: "exd5", weight: 20, tags: ["creative"] },
  ],
  // Responses to 1.d4 -> Queen's Gambit / King's Indian / Slav
  "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3": [
    { san: "d5", weight: 45, tags: ["master"] },
    { san: "Nf6", weight: 45, tags: ["tactical", "creative"] },
    { san: "e6", weight: 10, tags: ["master"] },
  ],
  // 1.d4 d5 2.c4 (Queen's Gambit)
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq d6": [
    { san: "c4", weight: 80, tags: ["master"] },
    { san: "Nf3", weight: 20, tags: ["creative"] },
  ],
  // Queen's Gambit 2.c4 -> QGD (e6) or Slav (c6)
  "rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3": [
    { san: "e6", weight: 50, tags: ["master"] },
    { san: "c6", weight: 40, tags: ["master", "tactical"] },
    { san: "dxc4", weight: 10, tags: ["creative"] },
  ],
  // Slav Defense 2...c6 3.Nf3
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -": [
    { san: "Nf3", weight: 65, tags: ["master"] },
    { san: "Nc3", weight: 35, tags: ["tactical"] },
  ],
  // Slav Defense 3.Nf3 Nf6
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq -": [
    { san: "Nf6", weight: 85, tags: ["master"] },
    { san: "e6", weight: 15, tags: ["creative"] },
  ],
  // 1.d4 Nf6 2.c4 -> King's Indian (g6) or e6
  "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -": [
    { san: "c4", weight: 80, tags: ["master"] },
    { san: "Nf3", weight: 20, tags: ["creative"] },
  ],
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3": [
    { san: "g6", weight: 55, tags: ["tactical", "creative"] },
    { san: "e6", weight: 35, tags: ["master"] },
    { san: "c5", weight: 10, tags: ["tactical"] },
  ],
  // King's Indian 2...g6 3.Nc3 Bg7
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq -": [
    { san: "Nc3", weight: 80, tags: ["master"] },
    { san: "Nf3", weight: 20, tags: ["creative"] },
  ],
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq -": [
    { san: "Bg7", weight: 90, tags: ["master", "tactical"] },
    { san: "d5", weight: 10, tags: ["creative"] },
  ],
};

const DIFFICULTY_MAP = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

const DIFFICULTY_LABELS = {
  1: "Easy",
  2: "Medium",
  3: "Hard",
  4: "Expert",
};

const STYLE_LABELS = {
  master: "Master AI",
  adaptive: "Adaptive AI",
  creative: "Creative AI",
  tactical: "Tactical AI",
};

const CENTER_SQUARES = new Set(["d4", "d5", "e4", "e5"]);
const EXTENDED_CENTER = new Set([
  "c3", "c4", "c5", "c6",
  "d3", "d6", "e3", "e6",
  "f3", "f4", "f5", "f6",
]);
const FLANK_SQUARES = new Set(["b2", "g2", "b7", "g7", "a4", "h4", "a5", "h5"]);

const PIECE_IMAGE_BASE =
  "https://chessboardjs.com/img/chesspieces/wikipedia/";

/**
 * Normalize a difficulty value (number or string) to integer 1..4.
 * @param {number|string} value
 * @returns {number}
 */
function normalizeDifficulty(value) {
  if (typeof value === "number" && value >= 1 && value <= 4) {
    return Math.round(value);
  }
  const key = String(value || "").trim().toLowerCase();
  return DIFFICULTY_MAP[key] || 2;
}

/**
 * Extract the 4-field position key from a FEN string for caching & book lookup.
 * @param {string} fen
 * @returns {string}
 */
function getPositionKey(fen) {
  return fen.split(" ").slice(0, 4).join(" ");
}

/**
 * Yield to the browser event loop so UI, timers, and animations stay responsive.
 * @returns {Promise<void>}
 */
function yieldToUI() {
  return new Promise((resolve) => {
    if (
      typeof requestAnimationFrame === "function" &&
      typeof document !== "undefined" &&
      !document.hidden
    ) {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/**
 * Local Alpha-Beta chess engine with Quiescence Search, Piece-Square Tables,
 * Opening Book, and Transposition Table.
 */
class ChessAI {
  constructor() {
    this.pieceValues = PIECE_VALUES;
    this.pst = PIECE_SQUARE_TABLES;
    this.openingBook = OPENING_BOOK;
    this.maxTTSize = 40000;
    this.transpositionTable = new Map();
    this.killerMoves = [];
    this.nodesSearched = 0;
    this.searchAborted = false;
  }

  /**
   * Evaluate board position in centipawns from White's perspective.
   * Positive means White is ahead; negative means Black is ahead.
   * @param {Chess} game
   * @param {string} [style="master"]
   * @param {number|null} [adaptiveBias=null]
   * @returns {number}
   */
  evaluateBoard(game, style = "master", adaptiveBias = null) {
    if (game.in_checkmate()) {
      return game.turn() === "w" ? -100000 : 100000;
    }
    if (
      game.in_draw() ||
      game.in_stalemate() ||
      game.in_threefold_repetition() ||
      (typeof game.insufficient_material === "function" &&
        game.insufficient_material())
    ) {
      return 0;
    }

    const board = game.board();
    let nonKingMaterial = 0;

    // First pass: total non-king material to detect endgame phase
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type !== "k") {
          nonKingMaterial += PIECE_VALUES[piece.type];
        }
      }
    }

    const isEndgame = nonKingMaterial <= 2600;
    let score = 0;
    let whiteBishops = 0;
    let blackBishops = 0;
    const whitePawnCols = [0, 0, 0, 0, 0, 0, 0, 0];
    const blackPawnCols = [0, 0, 0, 0, 0, 0, 0, 0];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) continue;

        const baseVal = PIECE_VALUES[piece.type];
        const tableKey =
          piece.type === "k" && isEndgame ? "kEndgame" : piece.type;
        const table = this.pst[tableKey];
        const pstRow = piece.color === "w" ? r : 7 - r;
        let positional = table[pstRow][c];

        if (piece.type === "b") {
          if (piece.color === "w") whiteBishops++;
          else blackBishops++;
        } else if (piece.type === "p") {
          if (piece.color === "w") whitePawnCols[c]++;
          else blackPawnCols[c]++;
        }

        // Tactical style values central activity slightly higher
        if (style === "tactical" && r >= 2 && r <= 5 && c >= 2 && c <= 5) {
          positional += 4;
        }

        const total = baseVal + positional;
        score += piece.color === "w" ? total : -total;
      }
    }

    // Bishop pair bonus
    if (whiteBishops >= 2) score += 30;
    if (blackBishops >= 2) score -= 30;

    // Doubled & isolated pawn penalties
    for (let c = 0; c < 8; c++) {
      if (whitePawnCols[c] > 1) score -= (whitePawnCols[c] - 1) * 15;
      if (blackPawnCols[c] > 1) score += (blackPawnCols[c] - 1) * 15;

      const wAdj =
        (c > 0 ? whitePawnCols[c - 1] : 0) +
        (c < 7 ? whitePawnCols[c + 1] : 0);
      if (whitePawnCols[c] > 0 && wAdj === 0) score -= 12;

      const bAdj =
        (c > 0 ? blackPawnCols[c - 1] : 0) +
        (c < 7 ? blackPawnCols[c + 1] : 0);
      if (blackPawnCols[c] > 0 && bAdj === 0) score += 12;
    }

    // Small check / tempo adjustment
    if (game.in_check()) {
      score += game.turn() === "w" ? -25 : 25;
    }

    // Adaptive style nudges evaluation toward solidity when opponent plays aggressively
    if (style === "adaptive" && typeof adaptiveBias === "number") {
      score += Math.round((adaptiveBias - 0.5) * -10);
    }

    return score;
  }

  /**
   * Order moves for effective alpha-beta cutoffs and style shaping.
   * @param {Array<Object>} moves
   * @param {{from: string, to: string}|null} killerMove
   * @param {string} [style="master"]
   * @param {{from: string, to: string}|null} [ttMove=null]
   * @param {number|null} [adaptiveBias=null]
   * @returns {Array<Object>}
   */
  orderMoves(
    moves,
    killerMove = null,
    style = "master",
    ttMove = null,
    adaptiveBias = null
  ) {
    const isTactical =
      style === "tactical" ||
      (style === "adaptive" && typeof adaptiveBias === "number" && adaptiveBias > 0.55);
    const isCreative = style === "creative";

    return moves
      .map((move) => {
        let priority = 0;

        if (ttMove && move.from === ttMove.from && move.to === ttMove.to) {
          priority += 100000;
        }
        if (move.promotion) {
          priority += 9000 + (PIECE_VALUES[move.promotion] || 0);
        }
        if (move.captured) {
          const mvvLva =
            PIECE_VALUES[move.captured] * 10 - PIECE_VALUES[move.piece];
          priority += 1000 + mvvLva + (isTactical ? 150 : 0);
        }
        if (move.san && (move.san.includes("+") || move.san.includes("#"))) {
          priority += isTactical ? 700 : 450;
        }
        if (
          killerMove &&
          move.from === killerMove.from &&
          move.to === killerMove.to
        ) {
          priority += 380;
        }
        if (move.flags && (move.flags.includes("k") || move.flags.includes("q"))) {
          priority += 220;
        }
        if (CENTER_SQUARES.has(move.to)) {
          priority += 65;
        } else if (EXTENDED_CENTER.has(move.to)) {
          priority += 25;
        }
        if (isCreative) {
          if (move.piece === "n") priority += 45;
          if (FLANK_SQUARES.has(move.to)) priority += 30;
        }

        return { move, priority };
      })
      .sort((a, b) => b.priority - a.priority)
      .map((entry) => entry.move);
  }

  /**
   * Check search time budget periodically to prevent UI hangs.
   * @param {number} deadline
   * @returns {boolean} true if aborted
   */
  checkTimeLimit(deadline) {
    this.nodesSearched++;
    if (
      deadline < Infinity &&
      (this.nodesSearched & 255) === 0 &&
      performance.now() >= deadline
    ) {
      this.searchAborted = true;
    }
    return this.searchAborted;
  }

  /**
   * Store an entry in the transposition table, enforcing the 40,000-entry cap.
   * @param {string} key
   * @param {Object} entry
   */
  storeTT(key, entry) {
    if (!this.transpositionTable.has(key) && this.transpositionTable.size >= this.maxTTSize) {
      const oldestKey = this.transpositionTable.keys().next().value;
      if (oldestKey !== undefined) {
        this.transpositionTable.delete(oldestKey);
      }
    }
    this.transpositionTable.set(key, entry);
  }

  /**
   * Quiescence search over tactical captures and promotions to avoid horizon blunders.
   * @param {Chess} game
   * @param {number} alpha
   * @param {number} beta
   * @param {boolean} isMaximizing
   * @param {number} qDepth
   * @param {number} [deadline=Infinity]
   * @param {string} [style="master"]
   * @param {number|null} [adaptiveBias=null]
   * @returns {number}
   */
  quiescence(
    game,
    alpha,
    beta,
    isMaximizing,
    qDepth,
    deadline = Infinity,
    style = "master",
    adaptiveBias = null
  ) {
    if (this.checkTimeLimit(deadline)) {
      return isMaximizing ? alpha : beta;
    }

    if (game.in_checkmate()) {
      return game.turn() === "w" ? -99900 : 99900;
    }
    if (
      game.in_draw() ||
      game.in_stalemate() ||
      game.in_threefold_repetition()
    ) {
      return 0;
    }

    const standPat = this.evaluateBoard(game, style, adaptiveBias);
    if (qDepth <= 0) {
      return standPat;
    }

    if (isMaximizing) {
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
    } else {
      if (standPat <= alpha) return alpha;
      if (standPat < beta) beta = standPat;
    }

    const tacticalMoves = game
      .moves({ verbose: true })
      .filter((m) => m.captured || m.promotion)
      .sort((a, b) => {
        const aScore =
          (a.captured ? PIECE_VALUES[a.captured] * 10 - PIECE_VALUES[a.piece] : 0) +
          (a.promotion ? PIECE_VALUES[a.promotion] : 0);
        const bScore =
          (b.captured ? PIECE_VALUES[b.captured] * 10 - PIECE_VALUES[b.piece] : 0) +
          (b.promotion ? PIECE_VALUES[b.promotion] : 0);
        return bScore - aScore;
      });

    if (isMaximizing) {
      for (const move of tacticalMoves) {
        game.move(move);
        const score = this.quiescence(
          game,
          alpha,
          beta,
          false,
          qDepth - 1,
          deadline,
          style,
          adaptiveBias
        );
        game.undo();
        if (this.searchAborted) return alpha;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    for (const move of tacticalMoves) {
      game.move(move);
      const score = this.quiescence(
        game,
        alpha,
        beta,
        true,
        qDepth - 1,
        deadline,
        style,
        adaptiveBias
      );
      game.undo();
      if (this.searchAborted) return beta;
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }

  /**
   * Alpha-Beta minimax with Transposition Table, killer moves, checkmate ply bonus,
   * quiescence search, and deadline protection.
   * @param {Chess} game
   * @param {number} depth
   * @param {number} alpha
   * @param {number} beta
   * @param {boolean} isMaximizing
   * @param {number} [ply=0]
   * @param {number} [deadline=Infinity]
   * @param {number} [maxQDepth=3]
   * @param {string} [style="master"]
   * @param {number|null} [adaptiveBias=null]
   * @returns {number}
   */
  minimax(
    game,
    depth,
    alpha,
    beta,
    isMaximizing,
    ply = 0,
    deadline = Infinity,
    maxQDepth = 3,
    style = "master",
    adaptiveBias = null
  ) {
    if (this.checkTimeLimit(deadline)) {
      return isMaximizing ? alpha : beta;
    }

    if (game.in_checkmate()) {
      return game.turn() === "w" ? -(100000 - ply) : 100000 - ply;
    }
    if (
      game.in_draw() ||
      game.in_stalemate() ||
      game.in_threefold_repetition() ||
      (typeof game.insufficient_material === "function" &&
        game.insufficient_material())
    ) {
      return 0;
    }

    const posKey = getPositionKey(game.fen());
    const ttEntry = this.transpositionTable.get(posKey);
    if (ttEntry && ttEntry.depth >= depth) {
      if (ttEntry.flag === "EXACT") return ttEntry.score;
      if (ttEntry.flag === "LOWER") alpha = Math.max(alpha, ttEntry.score);
      else if (ttEntry.flag === "UPPER") beta = Math.min(beta, ttEntry.score);
      if (alpha >= beta) return ttEntry.score;
    }

    if (depth <= 0) {
      if (maxQDepth > 0) {
        return this.quiescence(
          game,
          alpha,
          beta,
          isMaximizing,
          maxQDepth,
          deadline,
          style,
          adaptiveBias
        );
      }
      return this.evaluateBoard(game, style, adaptiveBias);
    }

    const origAlpha = alpha;
    const origBeta = beta;
    const killer = this.killerMoves[ply] || null;
    const ttMove = ttEntry ? ttEntry.bestMove : null;
    const moves = this.orderMoves(
      game.moves({ verbose: true }),
      killer,
      style,
      ttMove,
      adaptiveBias
    );

    let bestScore = isMaximizing ? -Infinity : Infinity;
    let bestMove = null;

    if (isMaximizing) {
      for (const move of moves) {
        game.move(move);
        const score = this.minimax(
          game,
          depth - 1,
          alpha,
          beta,
          false,
          ply + 1,
          deadline,
          maxQDepth,
          style,
          adaptiveBias
        );
        game.undo();

        if (this.searchAborted) return bestScore;

        if (score > bestScore) {
          bestScore = score;
          bestMove = { from: move.from, to: move.to };
        }
        if (score > alpha) alpha = score;
        if (beta <= alpha) {
          if (!move.captured) {
            this.killerMoves[ply] = { from: move.from, to: move.to };
          }
          break;
        }
      }
    } else {
      for (const move of moves) {
        game.move(move);
        const score = this.minimax(
          game,
          depth - 1,
          alpha,
          beta,
          true,
          ply + 1,
          deadline,
          maxQDepth,
          style,
          adaptiveBias
        );
        game.undo();

        if (this.searchAborted) return bestScore;

        if (score < bestScore) {
          bestScore = score;
          bestMove = { from: move.from, to: move.to };
        }
        if (score < beta) beta = score;
        if (beta <= alpha) {
          if (!move.captured) {
            this.killerMoves[ply] = { from: move.from, to: move.to };
          }
          break;
        }
      }
    }

    if (!this.searchAborted) {
      let flag = "EXACT";
      if (bestScore <= origAlpha) flag = "UPPER";
      else if (bestScore >= origBeta) flag = "LOWER";
      this.storeTT(posKey, { depth, score: bestScore, flag, bestMove });
    }

    return bestScore;
  }

  /**
   * Look up a legal opening book move for the current position if available.
   * @param {Chess} game
   * @param {number} difficulty
   * @param {string} style
   * @returns {Object|null}
   */
  getBookMove(game, difficulty, style) {
    if (difficulty <= 1 && game.history().length >= 2) {
      return null;
    }
    const key = getPositionKey(game.fen());
    const entries = this.openingBook[key];
    if (!entries || entries.length === 0) return null;

    const legalMoves = game.moves({ verbose: true });
    const candidates = [];

    for (const entry of entries) {
      const match = legalMoves.find((m) => m.san === entry.san);
      if (match) {
        let weight = entry.weight || 10;
        if (entry.tags && entry.tags.includes(style)) {
          weight *= 1.6;
        }
        candidates.push({ move: match, weight });
      }
    }

    if (candidates.length === 0) return null;

    // Pick deterministically highest weighted for tactical/master or weighted choice for variety
    if (style === "master" && difficulty >= 3) {
      candidates.sort((a, b) => b.weight - a.weight);
      return candidates[0].move;
    }

    const totalWeight = candidates.reduce((sum, c) => sum + c.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const candidate of candidates) {
      roll -= candidate.weight;
      if (roll <= 0) return candidate.move;
    }
    return candidates[0].move;
  }

  /**
   * Normalize options argument passed to getBestMove / getBestMoveAsync.
   * Accepts an options object, a numeric difficulty, or a string like "medium".
   * @param {Object|number|string} opts
   * @returns {{difficulty: number, style: string, adaptiveBias: number|null}}
   */
  normalizeOptions(opts) {
    if (typeof opts === "string" || typeof opts === "number") {
      return {
        difficulty: normalizeDifficulty(opts),
        style: "master",
        adaptiveBias: null,
      };
    }
    const safeOpts = opts || {};
    return {
      difficulty: normalizeDifficulty(safeOpts.difficulty),
      style: safeOpts.style || "master",
      adaptiveBias:
        typeof safeOpts.adaptiveBias === "number" ? safeOpts.adaptiveBias : null,
    };
  }

  /**
   * Build search configuration for a given difficulty level.
   * @param {number} difficulty
   * @returns {{maxDepth: number, qDepth: number, budgetMs: number, iterative: boolean}}
   */
  getSearchConfig(difficulty) {
    switch (difficulty) {
      case 1:
        return { maxDepth: 1, qDepth: 0, budgetMs: 250, iterative: false };
      case 2:
        return { maxDepth: 2, qDepth: 2, budgetMs: 500, iterative: false };
      case 3:
        return { maxDepth: 3, qDepth: 3, budgetMs: 800, iterative: false };
      case 4:
      default:
        return { maxDepth: 4, qDepth: 4, budgetMs: 850, iterative: true };
    }
  }

  /**
   * Pick a move from evaluated root results, adding weighted top-3 selection for Easy.
   * @param {Array<{move: Object, score: number}>} scoredMoves
   * @param {boolean} isWhite
   * @param {number} difficulty
   * @returns {Object|null}
   */
  selectFromRootResults(scoredMoves, isWhite, difficulty) {
    if (scoredMoves.length === 0) return null;

    scoredMoves.sort((a, b) => (isWhite ? b.score - a.score : a.score - b.score));

    if (difficulty === 1 && scoredMoves.length > 1) {
      const topN = scoredMoves.slice(0, Math.min(3, scoredMoves.length));
      const weights = [0.55, 0.3, 0.15].slice(0, topN.length);
      const total = weights.reduce((s, w) => s + w, 0);
      let roll = Math.random() * total;
      for (let i = 0; i < topN.length; i++) {
        roll -= weights[i];
        if (roll <= 0) return topN[i].move;
      }
    }

    return scoredMoves[0].move;
  }

  /**
   * Synchronous best-move calculation (also compatible with test harnesses).
   * @param {Chess} game
   * @param {Object|number|string} [opts={}]
   * @returns {Object|null}
   */
  getBestMove(game, opts = {}) {
    const { difficulty, style, adaptiveBias } = this.normalizeOptions(opts);
    const legalMoves = game.moves({ verbose: true });
    if (legalMoves.length === 0) return null;
    if (legalMoves.length === 1) return legalMoves[0];

    const bookMove = this.getBookMove(game, difficulty, style);
    if (bookMove) return bookMove;

    const config = this.getSearchConfig(difficulty);
    const isWhite = game.turn() === "w";
    const startDepth = config.iterative ? 1 : config.maxDepth;
    const deadline = performance.now() + config.budgetMs;

    this.nodesSearched = 0;
    this.killerMoves = [];

    let bestMove = legalMoves[0];

    for (let depth = startDepth; depth <= config.maxDepth; depth++) {
      this.searchAborted = false;
      const ordered = this.orderMoves(
        legalMoves,
        null,
        style,
        bestMove ? { from: bestMove.from, to: bestMove.to } : null,
        adaptiveBias
      );

      const scoredMoves = [];
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of ordered) {
        game.move(move);
        const score = this.minimax(
          game,
          depth - 1,
          alpha,
          beta,
          !isWhite,
          1,
          deadline,
          config.qDepth,
          style,
          adaptiveBias
        );
        game.undo();

        if (this.searchAborted) break;

        scoredMoves.push({ move, score });
        if (isWhite) {
          if (score > alpha) alpha = score;
        } else {
          if (score < beta) beta = score;
        }
      }

      if (!this.searchAborted && scoredMoves.length > 0) {
        bestMove = this.selectFromRootResults(scoredMoves, isWhite, difficulty);
      } else {
        break;
      }

      if (performance.now() >= deadline) break;
    }

    return bestMove;
  }

  /**
   * Asynchronous time-sliced best-move search. Yields to the browser every ~16ms
   * across root moves so animations, timers, and UI remain smooth.
   * @param {Chess} game
   * @param {Object|number|string} [opts={}]
   * @param {Function|null} [shouldAbort=null]
   * @returns {Promise<Object|null>}
   */
  async getBestMoveAsync(game, opts = {}, shouldAbort = null) {
    const { difficulty, style, adaptiveBias } = this.normalizeOptions(opts);
    // Work on a cloned Chess instance so UI/game state is never mutated during async yields
    const searchGame = new Chess(game.fen());
    const legalMoves = searchGame.moves({ verbose: true });
    if (legalMoves.length === 0) return null;
    if (legalMoves.length === 1) return legalMoves[0];

    const bookMove = this.getBookMove(searchGame, difficulty, style);
    if (bookMove) return bookMove;

    const config = this.getSearchConfig(difficulty);
    const isWhite = searchGame.turn() === "w";
    const startDepth = config.iterative ? 1 : config.maxDepth;
    const deadline = performance.now() + config.budgetMs;

    this.nodesSearched = 0;
    this.killerMoves = [];

    let bestMove = legalMoves[0];
    let sliceStart = performance.now();

    for (let depth = startDepth; depth <= config.maxDepth; depth++) {
      if (shouldAbort && shouldAbort()) return null;

      this.searchAborted = false;
      const ordered = this.orderMoves(
        legalMoves,
        null,
        style,
        bestMove ? { from: bestMove.from, to: bestMove.to } : null,
        adaptiveBias
      );

      const scoredMoves = [];
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of ordered) {
        if (shouldAbort && shouldAbort()) return null;

        searchGame.move(move);
        const score = this.minimax(
          searchGame,
          depth - 1,
          alpha,
          beta,
          !isWhite,
          1,
          deadline,
          config.qDepth,
          style,
          adaptiveBias
        );
        searchGame.undo();

        if (this.searchAborted) break;

        scoredMoves.push({ move, score });
        if (isWhite) {
          if (score > alpha) alpha = score;
        } else {
          if (score < beta) beta = score;
        }

        if (performance.now() - sliceStart >= 16) {
          await yieldToUI();
          sliceStart = performance.now();
          if (shouldAbort && shouldAbort()) return null;
        }
      }

      if (!this.searchAborted && scoredMoves.length > 0) {
        bestMove = this.selectFromRootResults(scoredMoves, isWhite, difficulty);
      } else {
        break;
      }

      if (performance.now() >= deadline) break;
    }

    return bestMove;
  }
}

/**
 * Interactive Chess application controller managing board UI, rules, timers,
 * AI turn scheduling, hints, promotion modal, history review, and analysis.
 */
class ChessApp {
  constructor() {
    this.ai = new ChessAI();
    this.game = new Chess();
    this.board = null;

    this.difficulty = 2;
    this.aiEngine = "master";
    this.soundEnabled = true;

    this.moveHistory = [];
    this.capturedPieces = { white: [], black: [] };
    this.gameTimer = { white: 600, black: 600 };
    this.activeTimer = null;
    this.timerInterval = null;
    this.gameStats = { wins: 0, losses: 0, draws: 0 };

    this.engineThinking = false;
    this.gameEnded = false;
    this.selectedSquare = null;
    this.lastDropTime = 0;
    this.lastMove = null;
    this.reviewIndex = null;
    this.analysisData = null;

    this.aiTimeout = null;
    this.hintTimeout = null;
    this.searchGeneration = 0;
    this.audioContext = null;
    this.playerStats = { moves: 0, captures: 0, checks: 0 };

    this.initializeControlsFromDOM();
    this.initializeGame();
    this.setupEventListeners();
    this.loadGameStats();
  }

  /**
   * Read initial difficulty and style selections from the DOM if present.
   */
  initializeControlsFromDOM() {
    const diffSelect = document.getElementById("difficultySelect");
    if (diffSelect) {
      this.difficulty = normalizeDifficulty(diffSelect.value);
    }
    const engineSelect = document.getElementById("aiEngineSelect");
    if (engineSelect && STYLE_LABELS[engineSelect.value]) {
      this.aiEngine = engineSelect.value;
    }
  }

  /**
   * Initialize Chessboard.js, status, eval bar, and timer.
   */
  initializeGame() {
    const config = {
      draggable: true,
      position: "start",
      onDragStart: this.onDragStart.bind(this),
      onDrop: this.onDrop.bind(this),
      onSnapEnd: this.onSnapEnd.bind(this),
      pieceTheme: `${PIECE_IMAGE_BASE}{piece}.png`,
    };

    if (typeof Chessboard === "function" && document.getElementById("board")) {
      this.board = Chessboard("board", config);
    }

    this.updateEngineStatus();
    this.updateStatus();
    this.updateCapturedPieces();
    this.startTimer();
  }

  /**
   * Wire up all DOM event listeners safely using standard DOM APIs.
   */
  setupEventListeners() {
    const bindClick = (id, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", handler);
    };

    bindClick("newGameBtn", () => this.newGame());
    bindClick("newGameModalBtn", () => this.newGame());
    bindClick("undoBtn", () => this.undoMove());
    bindClick("aiMoveBtn", () => this.requestAIMove());
    bindClick("hintBtn", () => this.showHint());
    bindClick("flipBtn", () => {
      if (this.board && typeof this.board.flip === "function") {
        this.board.flip();
        this.updateBoardHighlights();
      }
    });
    bindClick("soundToggle", () => this.toggleSound());
    bindClick("closeModalBtn", () => this.hideGameOverModal());
    bindClick("tabGame", () => this.switchTab("game"));
    bindClick("tabAnalysis", () => this.switchTab("analysis"));
    bindClick("startAnalysisBtn", () => this.startAnalysis());
    bindClick("analyzeModalBtn", () => {
      this.hideGameOverModal();
      this.switchTab("analysis");
      this.startAnalysis();
    });

    const diffSelect = document.getElementById("difficultySelect");
    if (diffSelect) {
      diffSelect.addEventListener("change", (e) => {
        this.setDifficulty(e.target.value);
      });
    }

    const engineSelect = document.getElementById("aiEngineSelect");
    if (engineSelect) {
      engineSelect.addEventListener("change", (e) => {
        this.setAIEngine(e.target.value);
      });
    }

    const boardEl = document.getElementById("board");
    if (boardEl) {
      boardEl.addEventListener("click", (e) => {
        const squareEl = e.target.closest(".square-55d63");
        if (!squareEl) return;
        const square = squareEl.getAttribute("data-square");
        if (square) {
          this.handleSquareClick(square);
        }
      });
    }
  }

  /**
   * Switch between Game and Analysis sidebar panels.
   * @param {"game"|"analysis"} tab
   */
  switchTab(tab) {
    const tabGame = document.getElementById("tabGame");
    const tabAnalysis = document.getElementById("tabAnalysis");
    const gamePanel = document.getElementById("gamePanel");
    const analysisPanel = document.getElementById("analysisPanel");

    const isGame = tab === "game";
    if (tabGame) {
      tabGame.classList.toggle("active", isGame);
      tabGame.setAttribute("aria-selected", String(isGame));
    }
    if (tabAnalysis) {
      tabAnalysis.classList.toggle("active", !isGame);
      tabAnalysis.setAttribute("aria-selected", String(!isGame));
    }
    if (gamePanel) gamePanel.classList.toggle("hidden", !isGame);
    if (analysisPanel) analysisPanel.classList.toggle("hidden", isGame);
  }

  /**
   * Compute player aggression ratio for adaptive AI style.
   * @returns {number}
   */
  getAdaptiveBias() {
    if (this.playerStats.moves === 0) return 0.5;
    return Math.min(
      1,
      (this.playerStats.captures + this.playerStats.checks) /
        this.playerStats.moves
    );
  }

  /**
   * Recompute player tactical stats from moveHistory (used after undo).
   */
  recomputePlayerStats() {
    this.playerStats = { moves: 0, captures: 0, checks: 0 };
    for (const entry of this.moveHistory) {
      if (entry.color === "w") {
        this.playerStats.moves++;
        if (entry.move.captured) this.playerStats.captures++;
        if (entry.san && (entry.san.includes("+") || entry.san.includes("#"))) {
          this.playerStats.checks++;
        }
      }
    }
  }

  /**
   * Check whether moving from `source` to `target` is a legal pawn promotion.
   * @param {string} source
   * @param {string} target
   * @returns {boolean}
   */
  isPromotionMove(source, target) {
    const piece = this.game.get(source);
    if (!piece || piece.type !== "p") return false;
    const promoRank = piece.color === "w" ? "8" : "1";
    if (target[1] !== promoRank) return false;
    return this.game
      .moves({ square: source, verbose: true })
      .some((m) => m.to === target && Boolean(m.promotion));
  }

  /**
   * Open #promotionModal (if present in DOM) and await the user's piece choice.
   * Returns "q" | "r" | "b" | "n", or null if cancelled.
   * @returns {Promise<string|null>}
   */
  showPromotionModal() {
    const modal = document.getElementById("promotionModal");
    if (!modal) {
      return Promise.resolve("q");
    }

    return new Promise((resolve) => {
      modal.classList.remove("hidden");

      const cleanup = (choice) => {
        modal.classList.add("hidden");
        modal.removeEventListener("click", onClick);
        document.removeEventListener("keydown", onKeyDown);
        resolve(choice);
      };

      const onClick = (e) => {
        const btn = e.target.closest("[data-piece], [data-promotion]");
        if (btn) {
          const piece =
            btn.getAttribute("data-piece") ||
            btn.getAttribute("data-promotion") ||
            "q";
          cleanup(piece.toLowerCase());
          return;
        }
        if (e.target === modal || e.target.closest("[data-cancel-promotion]")) {
          cleanup(null);
        }
      };

      const onKeyDown = (e) => {
        if (e.key === "Escape") {
          cleanup(null);
        }
      };

      modal.addEventListener("click", onClick);
      document.addEventListener("keydown", onKeyDown);
    });
  }

  /**
   * Exit move-history review mode and restore the live position on the board.
   */
  exitReviewMode() {
    if (this.reviewIndex === null) return;
    this.reviewIndex = null;
    if (this.board) {
      this.board.position(this.game.fen(), false);
    }
    this.updateActiveMoveHighlight();
    this.updateBoardHighlights();
  }

  /**
   * Chessboard.js drag-start handler. Only permits White moves on White's turn.
   */
  onDragStart(source, piece) {
    if (this.reviewIndex !== null) {
      this.exitReviewMode();
      return false;
    }
    if (this.game.game_over() || this.engineThinking) {
      return false;
    }
    const pieceColor = piece.startsWith("w") ? "w" : "b";
    if (pieceColor !== this.game.turn() || this.game.turn() !== "w") {
      return false;
    }

    this.selectedSquare = source;
    this.showPossibleMoves(source);
    return true;
  }

  /**
   * Chessboard.js drop handler. Handles promotion modal when applicable.
   */
  onDrop(source, target) {
    this.lastDropTime = Date.now();

    if (source === target) {
      return "snapback";
    }

    // Handle White pawn promotion with modal if present in DOM
    if (this.isPromotionMove(source, target) && document.getElementById("promotionModal")) {
      this.clearPossibleMoves();
      this.selectedSquare = null;
      this.showPromotionModal().then((choice) => {
        if (choice) {
          this.executePlayerMove(source, target, choice, true);
        }
      });
      return "snapback";
    }

    const moved = this.executePlayerMove(source, target, "q", false);
    if (!moved) {
      this.clearPossibleMoves();
      this.selectedSquare = null;
      return "snapback";
    }
    return undefined;
  }

  /**
   * Validate and execute a human move, update UI, and schedule AI response.
   * @param {string} source
   * @param {string} target
   * @param {string} [promotionChoice="q"]
   * @param {boolean} [syncBoard=false]
   * @returns {boolean}
   */
  executePlayerMove(source, target, promotionChoice = "q", syncBoard = false) {
    const fenBefore = this.game.fen();
    const move =
      promotionChoice === "q"
        ? this.game.move({
            from: source,
            to: target,
            promotion: "q",
          })
        : this.game.move({
            from: source,
            to: target,
            promotion: promotionChoice || "q",
          });

    if (move === null) {
      return false;
    }

    this.clearPossibleMoves();
    this.clearHint();
    this.selectedSquare = null;
    this.lastMove = { from: move.from, to: move.to };

    this.playerStats.moves++;
    if (move.captured) this.playerStats.captures++;
    if (move.san.includes("+") || move.san.includes("#")) {
      this.playerStats.checks++;
    }

    if (syncBoard && this.board) {
      this.board.position(this.game.fen(), true);
    }

    this.playSound(this.getSoundTypeForMove(move));
    this.addMoveToHistory(move, fenBefore);
    this.updateCapturedPieces();
    this.updateStatus();
    this.updateBoardHighlights();
    this.switchTimer();

    if (this.checkGameOver()) {
      return true;
    }

    if (this.game.turn() === "b") {
      this.scheduleAIMove();
    }
    return true;
  }

  /**
   * Chessboard.js snap-end handler to keep board synced for castling/en passant.
   */
  onSnapEnd() {
    if (this.board && this.reviewIndex === null) {
      this.board.position(this.game.fen(), false);
      this.updateBoardHighlights();
    }
  }

  /**
   * Schedule the Black AI move with a short delay so board animations settle.
   */
  scheduleAIMove() {
    if (this.aiTimeout) {
      clearTimeout(this.aiTimeout);
      this.aiTimeout = null;
    }
    const generation = this.searchGeneration;
    this.aiTimeout = setTimeout(() => {
      this.aiTimeout = null;
      if (
        generation === this.searchGeneration &&
        this.game.turn() === "b" &&
        !this.game.game_over()
      ) {
        this.makeComputerMove();
      }
    }, 120);
  }

  /**
   * Run the asynchronous AI search and apply Black's move if still valid.
   */
  async makeComputerMove() {
    if (
      this.game.turn() !== "b" ||
      this.game.game_over() ||
      this.engineThinking
    ) {
      return;
    }

    const generation = this.searchGeneration;
    this.engineThinking = true;
    const boardEl = document.getElementById("board");
    if (boardEl) boardEl.classList.add("thinking");
    this.updateEngineStatusText("Thinking...");

    try {
      const bestMove = await this.ai.getBestMoveAsync(
        this.game,
        {
          difficulty: this.difficulty,
          style: this.aiEngine,
          adaptiveBias: this.getAdaptiveBias(),
        },
        () => generation !== this.searchGeneration
      );

      if (
        generation !== this.searchGeneration ||
        this.game.turn() !== "b" ||
        this.game.game_over()
      ) {
        return;
      }

      if (bestMove) {
        const fenBefore = this.game.fen();
        const move = this.game.move(bestMove);
        if (move) {
          this.clearPossibleMoves();
          this.clearHint();
          this.selectedSquare = null;
          this.reviewIndex = null;
          this.lastMove = { from: move.from, to: move.to };

          if (this.board) {
            this.board.position(this.game.fen(), true);
          }

          this.playSound(this.getSoundTypeForMove(move));
          this.addMoveToHistory(move, fenBefore);
          this.updateCapturedPieces();
          this.updateStatus();
          this.updateBoardHighlights();
          this.switchTimer();
          this.checkGameOver();
        }
      }
    } catch (error) {
      console.error("AI move error:", error);
    } finally {
      if (generation === this.searchGeneration) {
        this.engineThinking = false;
        if (boardEl) boardEl.classList.remove("thinking");
        this.updateEngineStatus();
      }
    }
  }

  /**
   * Request a manual AI move when it is Black's turn.
   */
  requestAIMove() {
    if (this.game.game_over() || this.engineThinking || this.game.turn() !== "b") {
      return;
    }
    this.exitReviewMode();
    this.selectedSquare = null;
    this.clearPossibleMoves();
    this.makeComputerMove();
  }

  /**
   * Show a tactical/master-level hint for the current player using .highlight-square.
   */
  showHint() {
    if (this.game.game_over() || this.engineThinking) return;
    if (this.reviewIndex !== null) {
      this.exitReviewMode();
    }

    this.clearHint();

    const bestMove = this.ai.getBestMove(this.game, {
      difficulty: 3,
      style: "master",
    });

    if (!bestMove) return;

    const fromEl = document.querySelector(`#board .square-${bestMove.from}`);
    const toEl = document.querySelector(`#board .square-${bestMove.to}`);
    if (fromEl) fromEl.classList.add("highlight-square");
    if (toEl) toEl.classList.add("highlight-square");

    const bestMoveEl = document.getElementById("bestMove");
    if (bestMoveEl) {
      bestMoveEl.textContent = `Hint: ${bestMove.san}`;
    }

    this.hintTimeout = setTimeout(() => {
      this.clearHint();
    }, 3500);
  }

  /**
   * Clear any active hint square highlights and hint text.
   */
  clearHint() {
    if (this.hintTimeout) {
      clearTimeout(this.hintTimeout);
      this.hintTimeout = null;
    }
    document
      .querySelectorAll("#board .square-55d63.highlight-square")
      .forEach((sq) => sq.classList.remove("highlight-square"));
    const bestMoveEl = document.getElementById("bestMove");
    if (bestMoveEl) bestMoveEl.textContent = "";
  }

  /**
   * Append a played move with its pre-move FEN to history and re-render list.
   * @param {Object} move
   * @param {string} fenBefore
   */
  addMoveToHistory(move, fenBefore) {
    this.moveHistory.push({
      move,
      san: move.san,
      from: move.from,
      to: move.to,
      color: move.color,
      fenBefore,
      fen: this.game.fen(),
    });
    this.reviewIndex = null;
    this.updateMoveHistoryDisplay();
  }

  /**
   * Render move history into #moveList safely without HTML interpolation.
   */
  updateMoveHistoryDisplay() {
    const moveList = document.getElementById("moveList");
    if (!moveList) return;
    moveList.textContent = "";

    for (let i = 0; i < this.moveHistory.length; i += 2) {
      const moveNumber = Math.floor(i / 2) + 1;
      const whiteMove = this.moveHistory[i];
      const blackMove = this.moveHistory[i + 1];

      const pairEl = document.createElement("div");
      pairEl.className = "move-pair";

      const numEl = document.createElement("span");
      numEl.className = "move-number";
      numEl.textContent = `${moveNumber}.`;
      pairEl.appendChild(numEl);

      pairEl.appendChild(this.createMoveSpan(whiteMove.san, i));
      if (blackMove) {
        pairEl.appendChild(this.createMoveSpan(blackMove.san, i + 1));
      }

      moveList.appendChild(pairEl);
    }

    this.updateActiveMoveHighlight();
    moveList.scrollTop = moveList.scrollHeight;
  }

  /**
   * Create a clickable move element for #moveList.
   * @param {string} san
   * @param {number} moveIndex
   * @returns {HTMLSpanElement}
   */
  createMoveSpan(san, moveIndex) {
    const span = document.createElement("span");
    span.className = "move";
    span.dataset.moveIndex = String(moveIndex);
    span.textContent = san;
    span.addEventListener("click", () => this.goToMove(moveIndex));
    return span;
  }

  /**
   * Highlight the active move in move history when reviewing.
   */
  updateActiveMoveHighlight() {
    const targetIdx =
      this.reviewIndex !== null
        ? this.reviewIndex
        : this.moveHistory.length - 1;
    document.querySelectorAll("#moveList .move").forEach((el) => {
      const idx = Number(el.dataset.moveIndex);
      el.classList.toggle("active", idx === targetIdx && targetIdx >= 0);
    });
  }

  /**
   * Inspect a past position without mutating the live game state.
   * @param {number} moveIndex
   */
  goToMove(moveIndex) {
    if (moveIndex < 0 || moveIndex >= this.moveHistory.length) return;

    const entry = this.moveHistory[moveIndex];
    this.reviewIndex =
      moveIndex === this.moveHistory.length - 1 ? null : moveIndex;

    this.selectedSquare = null;
    this.clearPossibleMoves();

    if (this.board) {
      this.board.position(entry.fen, false);
    }

    this.updateActiveMoveHighlight();
    const previewGame = new Chess(entry.fen);
    this.updateBoardHighlights(previewGame, {
      from: entry.from,
      to: entry.to,
    });
    this.updateEvaluation(previewGame);
  }

  /**
   * Compute captured pieces from move history and render safely into DOM.
   */
  updateCapturedPieces() {
    const order = { q: 5, r: 4, b: 3, n: 2, p: 1 };
    this.capturedPieces = { white: [], black: [] };

    for (const entry of this.moveHistory) {
      if (entry.move && entry.move.captured) {
        const victimColor = entry.color === "w" ? "black" : "white";
        this.capturedPieces[victimColor].push(entry.move.captured);
      }
    }

    this.capturedPieces.white.sort((a, b) => (order[b] || 0) - (order[a] || 0));
    this.capturedPieces.black.sort((a, b) => (order[b] || 0) - (order[a] || 0));
    this.updateCapturedPiecesDisplay();
  }

  /**
   * Render captured piece icons using safe DOM creation.
   */
  updateCapturedPiecesDisplay() {
    const renderGroup = (containerId, colorPrefix, pieces) => {
      const container = document.getElementById(containerId);
      if (!container) return;
      container.textContent = "";
      for (const piece of pieces) {
        const div = document.createElement("div");
        div.className = "captured-piece";
        div.style.backgroundImage = `url('${PIECE_IMAGE_BASE}${colorPrefix}${piece.toUpperCase()}.png')`;
        container.appendChild(div);
      }
    };

    renderGroup("whiteCaptured", "w", this.capturedPieces.white);
    renderGroup("blackCaptured", "b", this.capturedPieces.black);
  }

  /**
   * Start or restart the 1-second game clock interval.
   */
  startTimer() {
    clearInterval(this.timerInterval);
    this.activeTimer = "white";
    this.updateTimerDisplay();

    this.timerInterval = setInterval(() => {
      if (this.activeTimer && this.gameTimer[this.activeTimer] > 0) {
        this.gameTimer[this.activeTimer]--;
        this.updateTimerDisplay();
        if (this.gameTimer[this.activeTimer] === 0) {
          this.endGameByTime();
        }
      }
    }, 1000);
  }

  /**
   * Switch active clock between White and Black.
   */
  switchTimer() {
    this.activeTimer = this.game.turn() === "w" ? "white" : "black";
    this.updateTimerDisplay();
  }

  /**
   * Update timer text and active indicator classes.
   */
  updateTimerDisplay() {
    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    };

    const whiteTimer = document.getElementById("whiteTimer");
    const blackTimer = document.getElementById("blackTimer");
    if (whiteTimer) whiteTimer.textContent = formatTime(this.gameTimer.white);
    if (blackTimer) blackTimer.textContent = formatTime(this.gameTimer.black);

    document.querySelectorAll(".timer").forEach((el) => {
      const side = el.getAttribute("data-timer");
      el.classList.toggle("active", side === this.activeTimer);
    });
  }

  /**
   * Update turn/check/game-over status text and live evaluation display.
   */
  updateStatus() {
    const turn = this.game.turn() === "w" ? "White" : "Black";
    let status = `${turn} to move`;

    if (this.game.in_checkmate()) {
      const winner = this.game.turn() === "w" ? "Black" : "White";
      status = `Checkmate! ${winner} wins!`;
    } else if (this.game.in_stalemate()) {
      status = "Stalemate! Game is a draw.";
    } else if (this.game.in_draw()) {
      status = "Draw! Game ended in a draw.";
    } else if (this.game.in_check()) {
      status += " - Check!";
    }

    const statusEl = document.getElementById("status");
    if (statusEl) statusEl.textContent = status;

    this.updateEvaluation(this.game);
  }

  /**
   * Update #evaluation text and #evalBarFill (5%-95% White advantage bar).
   * @param {Chess} [targetGame=this.game]
   */
  updateEvaluation(targetGame = this.game) {
    const cp = this.ai.evaluateBoard(targetGame, this.aiEngine);
    const pawns = cp / 100;
    let evalText = "Even (0.0)";

    if (Math.abs(cp) >= 90000) {
      evalText = cp > 0 ? "Mate for White" : "Mate for Black";
    } else if (Math.abs(cp) >= 30) {
      const sign = pawns > 0 ? "+" : "";
      const leader = pawns > 0 ? "White ahead" : "Black ahead";
      evalText = `${sign}${pawns.toFixed(1)} (${leader})`;
    }

    const evalEl = document.getElementById("evaluation");
    if (evalEl) evalEl.textContent = evalText;

    const evalBarFill = document.getElementById("evalBarFill");
    if (evalBarFill) {
      const rawPct = 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1);
      const clampedPct = Math.max(5, Math.min(95, rawPct));
      const parent = evalBarFill.parentElement;
      const isVertical =
        parent && parent.clientHeight > parent.clientWidth * 1.5;
      if (isVertical) {
        evalBarFill.style.height = `${clampedPct.toFixed(1)}%`;
      } else {
        evalBarFill.style.width = `${clampedPct.toFixed(1)}%`;
      }
      evalBarFill.setAttribute("aria-valuenow", String(Math.round(clampedPct)));
    }
  }

  /**
   * Update #engineStatus with formatted "${styleName} · ${diffName}".
   * @param {string|null} [overrideText=null]
   */
  updateEngineStatus(overrideText = null) {
    const styleName = STYLE_LABELS[this.aiEngine] || "Master AI";
    const diffName = DIFFICULTY_LABELS[this.difficulty] || "Medium";
    this.updateEngineStatusText(
      overrideText || `${styleName} · ${diffName}`
    );
  }

  /**
   * Set raw text on #engineStatus.
   * @param {string} text
   */
  updateEngineStatusText(text) {
    const el = document.getElementById("engineStatus");
    if (el) el.textContent = text;
  }

  /**
   * Check whether the game has ended and trigger the game-over modal if so.
   * @returns {boolean}
   */
  checkGameOver() {
    if (this.gameEnded) return true;
    if (!this.game.game_over()) return false;

    clearInterval(this.timerInterval);
    this.activeTimer = null;
    this.updateTimerDisplay();

    let result = "";
    let message = "";

    if (this.game.in_checkmate()) {
      if (this.game.turn() === "w") {
        result = "You Lost";
        message = "Black (AI) wins by checkmate.";
        this.gameStats.losses++;
      } else {
        result = "You Won!";
        message = "Congratulations! You checkmated the AI.";
        this.gameStats.wins++;
      }
      this.playSound("gameOver");
    } else {
      result = "Draw";
      message = this.game.in_stalemate()
        ? "The game ended in stalemate."
        : "The game ended in a draw.";
      this.gameStats.draws++;
      this.playSound("draw");
    }

    this.saveGameStats();
    this.showGameOverModal(result, message);
    return true;
  }

  /**
   * End the game when a player's clock reaches 0:00.
   */
  endGameByTime() {
    clearInterval(this.timerInterval);
    const timedOutSide = this.activeTimer;
    this.activeTimer = null;
    this.updateTimerDisplay();

    const winner = timedOutSide === "white" ? "Black (AI)" : "White";
    if (timedOutSide === "white") {
      this.gameStats.losses++;
    } else {
      this.gameStats.wins++;
    }

    this.saveGameStats();
    this.showGameOverModal(
      "Time's Up!",
      `${winner} wins on time.`
    );
    this.playSound("gameOver");
  }

  /**
   * Show the game-over modal with result and message.
   * @param {string} result
   * @param {string} message
   */
  showGameOverModal(result, message) {
    if (this.gameEnded) return;
    this.gameEnded = true;

    const resultEl = document.getElementById("gameResult");
    const msgEl = document.getElementById("gameResultMessage");
    const modalEl = document.getElementById("gameOverModal");

    if (resultEl) resultEl.textContent = result;
    if (msgEl) msgEl.textContent = message;
    if (modalEl) modalEl.classList.remove("hidden");

    this.updateScoreDisplay();
  }

  /**
   * Hide the game-over modal.
   */
  hideGameOverModal() {
    const modalEl = document.getElementById("gameOverModal");
    if (modalEl) modalEl.classList.add("hidden");
  }

  /**
   * Cancel any pending AI timers or in-flight async AI searches.
   */
  cancelPendingAI() {
    this.searchGeneration++;
    if (this.aiTimeout) {
      clearTimeout(this.aiTimeout);
      this.aiTimeout = null;
    }
    this.engineThinking = false;
    const boardEl = document.getElementById("board");
    if (boardEl) boardEl.classList.remove("thinking");
    this.updateEngineStatus();
  }

  /**
   * Reset board, clocks, history, highlights, and start a fresh game.
   */
  newGame() {
    this.cancelPendingAI();
    this.clearHint();
    this.clearPossibleMoves();

    this.game.reset();
    if (this.board) this.board.start();

    this.moveHistory = [];
    this.capturedPieces = { white: [], black: [] };
    this.gameTimer = { white: 600, black: 600 };
    this.playerStats = { moves: 0, captures: 0, checks: 0 };
    this.selectedSquare = null;
    this.lastMove = null;
    this.reviewIndex = null;
    this.analysisData = null;
    this.gameEnded = false;

    this.updateMoveHistoryDisplay();
    this.updateCapturedPiecesDisplay();
    this.hideGameOverModal();
    this.updateBoardHighlights();
    this.updateStatus();
    this.startTimer();
    this.playSound("newGame");
  }

  /**
   * Undo back to White's turn, restoring timers, captured pieces, and highlights.
   */
  undoMove() {
    if (this.moveHistory.length === 0) return;

    this.cancelPendingAI();
    this.clearHint();
    this.clearPossibleMoves();
    this.reviewIndex = null;

    // Undo Black's move (if any) and White's last move so White is to move
    this.game.undo();
    this.moveHistory.pop();
    if (this.game.turn() === "b" && this.moveHistory.length > 0) {
      this.game.undo();
      this.moveHistory.pop();
    }

    const lastEntry = this.moveHistory[this.moveHistory.length - 1] || null;
    this.lastMove = lastEntry ? { from: lastEntry.from, to: lastEntry.to } : null;
    this.selectedSquare = null;
    this.gameEnded = false;
    this.activeTimer = "white";

    if (this.board) {
      this.board.position(this.game.fen(), false);
    }

    this.recomputePlayerStats();
    this.updateMoveHistoryDisplay();
    this.updateCapturedPieces();
    this.updateBoardHighlights();
    this.updateStatus();
    this.updateTimerDisplay();
    this.hideGameOverModal();
    this.playSound("move");

    if (!this.timerInterval) {
      this.startTimer();
    }
  }

  /**
   * Update difficulty level (1..4 or string) and refresh status pill.
   * @param {number|string} level
   */
  setDifficulty(level) {
    this.difficulty = normalizeDifficulty(level);
    this.updateEngineStatus();
  }

  /**
   * Update active AI playing style and refresh status pill.
   * @param {string} engineKey
   */
  setAIEngine(engineKey) {
    if (STYLE_LABELS[engineKey]) {
      this.aiEngine = engineKey;
    }
    this.updateEngineStatus();
  }

  /**
   * Toggle sound effects on or off.
   */
  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    const btn = document.getElementById("soundToggle");
    if (btn) {
      btn.textContent = this.soundEnabled ? "Sound On" : "Sound Off";
    }
  }

  /**
   * Determine the appropriate sound effect name for a chess.js move object.
   * @param {Object} move
   * @returns {string}
   */
  getSoundTypeForMove(move) {
    if (this.game.in_check()) return "check";
    if (move.captured) return "capture";
    return "move";
  }

  /**
   * Play a synthesized sound effect reusing a single lazy-created AudioContext.
   * @param {string} type
   */
  playSound(type) {
    if (!this.soundEnabled || typeof window === "undefined") return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext.state === "suspended") {
        this.audioContext.resume().catch(() => {});
      }

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      const frequencies = {
        move: 540,
        capture: 380,
        check: 820,
        gameOver: 300,
        newGame: 680,
        draw: 460,
      };

      const now = this.audioContext.currentTime;
      oscillator.frequency.value = frequencies[type] || 540;
      oscillator.type = "sine";
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      oscillator.start(now);
      oscillator.stop(now + 0.18);
    } catch (error) {
      // Ignore audio errors in restricted browser autoplay contexts
    }
  }

  /**
   * Clear legal move & selection square highlights.
   */
  clearPossibleMoves() {
    document
      .querySelectorAll(
        "#board .square-55d63.selected-square, #board .square-55d63.possible-move, #board .square-55d63.capture-move"
      )
      .forEach((sq) => {
        sq.classList.remove("selected-square", "possible-move", "capture-move");
      });
  }

  /**
   * Highlight legal destination squares for the piece on `square`.
   * @param {string} square
   */
  showPossibleMoves(square) {
    this.clearPossibleMoves();

    const moves = this.game.moves({ square, verbose: true });
    if (moves.length === 0) return;

    const selectedEl = document.querySelector(`#board .square-${square}`);
    if (selectedEl) selectedEl.classList.add("selected-square");

    for (const move of moves) {
      const sqEl = document.querySelector(`#board .square-${move.to}`);
      if (!sqEl) continue;
      sqEl.classList.add(move.captured ? "capture-move" : "possible-move");
    }
  }

  /**
   * Find the square name (e.g. "e1") of the King for the specified color.
   * @param {Chess} targetGame
   * @param {"w"|"b"} color
   * @returns {string|null}
   */
  findKingSquare(targetGame, color) {
    const board = targetGame.board();
    const files = "abcdefgh";
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === "k" && piece.color === color) {
          return `${files[c]}${8 - r}`;
        }
      }
    }
    return null;
  }

  /**
   * Apply .last-move-square and .in-check-square highlights to the board.
   * @param {Chess} [targetGame=this.game]
   * @param {{from: string, to: string}|null} [moveRef=this.lastMove]
   */
  updateBoardHighlights(targetGame = this.game, moveRef = this.lastMove) {
    document
      .querySelectorAll(
        "#board .square-55d63.last-move-square, #board .square-55d63.in-check-square"
      )
      .forEach((sq) => {
        sq.classList.remove("last-move-square", "in-check-square");
      });

    if (moveRef) {
      const fromEl = document.querySelector(`#board .square-${moveRef.from}`);
      const toEl = document.querySelector(`#board .square-${moveRef.to}`);
      if (fromEl) fromEl.classList.add("last-move-square");
      if (toEl) toEl.classList.add("last-move-square");
    }

    if (targetGame.in_check()) {
      const kingSquare = this.findKingSquare(targetGame, targetGame.turn());
      if (kingSquare) {
        const kingEl = document.querySelector(`#board .square-${kingSquare}`);
        if (kingEl) kingEl.classList.add("in-check-square");
      }
    }
  }

  /**
   * Handle click-to-select and click-to-move on board squares.
   * @param {string} square
   */
  handleSquareClick(square) {
    if (Date.now() - this.lastDropTime < 100) return;

    if (this.reviewIndex !== null) {
      this.exitReviewMode();
      return;
    }

    if (
      this.game.game_over() ||
      this.engineThinking ||
      this.game.turn() !== "w"
    ) {
      return;
    }

    const piece = this.game.get(square);

    if (this.selectedSquare) {
      if (this.selectedSquare === square) {
        this.clearPossibleMoves();
        this.selectedSquare = null;
        return;
      }

      const legalMoves = this.game.moves({
        square: this.selectedSquare,
        verbose: true,
      });
      const matchingMove = legalMoves.find((m) => m.to === square);

      if (matchingMove) {
        const fromSquare = this.selectedSquare;
        if (
          this.isPromotionMove(fromSquare, square) &&
          document.getElementById("promotionModal")
        ) {
          this.clearPossibleMoves();
          this.selectedSquare = null;
          this.showPromotionModal().then((choice) => {
            if (choice) {
              this.executePlayerMove(fromSquare, square, choice, true);
            }
          });
          return;
        }

        this.executePlayerMove(fromSquare, square, "q", true);
        return;
      }

      if (piece && piece.color === "w") {
        this.selectedSquare = square;
        this.showPossibleMoves(square);
      } else {
        this.clearPossibleMoves();
        this.selectedSquare = null;
      }
      return;
    }

    if (piece && piece.color === "w") {
      this.selectedSquare = square;
      this.showPossibleMoves(square);
    }
  }

  /**
   * Run post-game analysis via AnalysisEngine and render results safely.
   */
  async startAnalysis() {
    const summaryEl = document.getElementById("analysisSummary");
    const btnEl = document.getElementById("startAnalysisBtn");
    const moveListEl = document.getElementById("analysisMoveList");

    if (this.moveHistory.length === 0) {
      if (summaryEl) summaryEl.textContent = "No moves to analyze yet.";
      return;
    }
    if (typeof AnalysisEngine !== "function") {
      if (summaryEl) summaryEl.textContent = "Analysis engine unavailable.";
      return;
    }

    if (btnEl) {
      btnEl.textContent = "Analyzing... 0%";
      btnEl.disabled = true;
    }

    try {
      const engine = new AnalysisEngine();
      const movesData = await engine.analyzeMoves(
        this.moveHistory,
        (current, total) => {
          if (btnEl && total > 0) {
            btnEl.textContent = `Analyzing... ${Math.round(
              (current / total) * 100
            )}%`;
          }
        }
      );

      this.analysisData = movesData;

      if (typeof AnalysisGraph !== "undefined") {
        AnalysisGraph.render("evalGraph", movesData);
      }

      if (moveListEl) moveListEl.textContent = "";

      let blunders = 0;
      let mistakes = 0;
      let brilliants = 0;

      movesData.forEach((m, idx) => {
        const classInfo =
          typeof MoveClassifier !== "undefined"
            ? MoveClassifier.classify(
                m.player,
                m.scoreBefore,
                m.scoreAfter,
                m.notation,
                m.bestMoveBefore
              )
            : { classification: "Move", explanation: "" };
        m.classInfo = classInfo;

        if (classInfo.classification.includes("Blunder")) blunders++;
        if (classInfo.classification.includes("Mistake")) mistakes++;
        if (classInfo.classification.includes("Brilliant")) brilliants++;

        if (moveListEl) {
          const row = document.createElement("div");
          row.className = "move-pair analysis-move";
          row.dataset.moveIndex = String(idx);

          const numSpan = document.createElement("span");
          numSpan.className = "move-number";
          numSpan.textContent = m.player === "w" ? `${m.moveNumber}.` : "...";

          const sanSpan = document.createElement("span");
          sanSpan.className = "move";
          sanSpan.textContent = m.notation;

          const classSpan = document.createElement("span");
          classSpan.className = "move";
          classSpan.style.fontSize = "0.8rem";
          classSpan.textContent = classInfo.classification;

          row.appendChild(numSpan);
          row.appendChild(sanSpan);
          row.appendChild(classSpan);
          row.addEventListener("click", () => this.showAnalysisDetails(idx));
          moveListEl.appendChild(row);
        }
      });

      const accuracy =
        typeof AccuracyCalculator !== "undefined"
          ? AccuracyCalculator.calculate(movesData)
          : { white: "100", black: "100" };

      const opening =
        typeof OpeningBook !== "undefined" &&
        typeof OpeningBook.detectOpening === "function"
          ? OpeningBook.detectOpening(this.moveHistory)
          : { name: "Standard Game", eco: "-" };

      if (summaryEl) {
        summaryEl.textContent = "";

        const accGrid = document.createElement("div");
        accGrid.style.display = "grid";
        accGrid.style.gridTemplateColumns = "1fr 1fr";
        accGrid.style.gap = "10px";
        accGrid.appendChild(
          this.createLabeledStat("White Accuracy:", `${accuracy.white}%`)
        );
        accGrid.appendChild(
          this.createLabeledStat("Black Accuracy:", `${accuracy.black}%`)
        );

        const openingLine = this.createLabeledStat(
          "Opening:",
          `${opening.name} (${opening.eco})`
        );
        openingLine.style.marginTop = "10px";

        const countsLine = document.createElement("div");
        countsLine.style.marginTop = "10px";
        countsLine.appendChild(
          this.createColoredSpan("var(--danger-color)", `Blunders: ${blunders}`)
        );
        countsLine.appendChild(document.createTextNode(" | "));
        countsLine.appendChild(
          this.createColoredSpan(
            "var(--warning-color)",
            `Mistakes: ${mistakes}`
          )
        );
        countsLine.appendChild(document.createTextNode(" | "));
        countsLine.appendChild(
          this.createColoredSpan(
            "var(--primary-color)",
            `Brilliants: ${brilliants}`
          )
        );

        summaryEl.appendChild(accGrid);
        summaryEl.appendChild(openingLine);
        summaryEl.appendChild(countsLine);
      }

      if (btnEl) btnEl.textContent = "Re-Analyze Game";
    } catch (error) {
      console.error("Analysis error:", error);
      if (summaryEl) summaryEl.textContent = "Error during analysis.";
      if (btnEl) btnEl.textContent = "Analyze Game";
    } finally {
      if (btnEl) btnEl.disabled = false;
    }
  }

  /**
   * Create a labeled stat container using textContent (XSS-safe).
   * @param {string} label
   * @param {string} value
   * @returns {HTMLDivElement}
   */
  createLabeledStat(label, value) {
    const div = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = `${label} `;
    div.appendChild(strong);
    div.appendChild(document.createTextNode(value));
    return div;
  }

  /**
   * Create a colored text span safely.
   * @param {string} color
   * @param {string} text
   * @returns {HTMLSpanElement}
   */
  createColoredSpan(color, text) {
    const span = document.createElement("span");
    span.style.color = color;
    span.textContent = text;
    return span;
  }

  /**
   * Display details for an analyzed move and jump the board preview to it.
   * @param {number} index
   */
  showAnalysisDetails(index) {
    if (!this.analysisData || !this.analysisData[index]) return;

    document.querySelectorAll(".analysis-move").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.moveIndex) === index);
    });

    const m = this.analysisData[index];
    this.goToMove(index);

    const detailsEl = document.getElementById("moveDetails");
    if (!detailsEl) return;
    detailsEl.textContent = "";

    const rows = [
      [
        `${m.player === "w" ? "White" : "Black"} played:`,
        m.notation,
      ],
      ["Classification:", m.classInfo.classification],
      [
        "Evaluation:",
        `${Number(m.scoreBefore).toFixed(2)} -> ${Number(m.scoreAfter).toFixed(
          2
        )}`,
      ],
      ["Best Move:", m.bestMoveBefore || "N/A"],
    ];

    for (const [label, value] of rows) {
      const line = this.createLabeledStat(label, value);
      line.style.marginBottom = "8px";
      detailsEl.appendChild(line);
    }

    const explanationEl = document.createElement("div");
    explanationEl.style.marginTop = "12px";
    explanationEl.style.fontStyle = "italic";
    explanationEl.textContent = m.classInfo.explanation || "";
    detailsEl.appendChild(explanationEl);
  }

  /**
   * Persist wins/losses/draws to localStorage.
   */
  saveGameStats() {
    try {
      localStorage.setItem("chessGameStats", JSON.stringify(this.gameStats));
    } catch (error) {
      // Ignore storage failures in private browsing / sandboxed contexts
    }
  }

  /**
   * Load persisted wins/losses/draws from localStorage.
   */
  loadGameStats() {
    try {
      const saved = localStorage.getItem("chessGameStats");
      if (saved) {
        this.gameStats = { ...this.gameStats, ...JSON.parse(saved) };
      }
    } catch (error) {
      this.gameStats = { wins: 0, losses: 0, draws: 0 };
    }
    this.updateScoreDisplay();
  }

  /**
   * Update #whiteScore and #blackScore badges.
   */
  updateScoreDisplay() {
    const whiteScore = document.getElementById("whiteScore");
    const blackScore = document.getElementById("blackScore");
    if (whiteScore) whiteScore.textContent = String(this.gameStats.wins || 0);
    if (blackScore) blackScore.textContent = String(this.gameStats.losses || 0);
  }
}

const ModernChessGame = ChessApp;

if (typeof window !== "undefined") {
  window.ChessWithAI = { ChessAI, ChessApp };
  window.ChessAI = ChessAI;
  window.ChessApp = ChessApp;
  window.ModernChessGame = ModernChessGame;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { ChessAI, ChessApp, ModernChessGame };
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const bootChessApp = () => {
    if (document.getElementById("board")) {
      if (typeof Chess === "function" && typeof Chessboard === "function") {
        window.chessGame = new ChessApp();
      } else {
        const statusEl = document.getElementById("status");
        if (statusEl) {
          statusEl.textContent = "Failed to load chess libraries. Check your network connection and reload.";
        }
      }
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootChessApp);
  } else {
    bootChessApp();
  }
}
