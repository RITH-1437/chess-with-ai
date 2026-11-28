class AnalysisEngine {
    constructor() {
        this.evaluator = new ChessEvaluator();
        this.pieceOrderValues = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 20 };
    }

    scoreMoveForOrdering(move) {
        let score = 0;
        if (move.captured) {
            const victim = this.pieceOrderValues[move.captured] || 1;
            const attacker = this.pieceOrderValues[move.piece] || 1;
            score += 10 * victim - attacker;
        }
        if (move.promotion) {
            score += 8 + (this.pieceOrderValues[move.promotion] || 9);
        }
        if (move.san && (move.san.includes('+') || move.san.includes('#'))) {
            score += 5;
        }
        return score;
    }

    normalizeScore(score) {
        if (!Number.isFinite(score)) return 0;
        if (score >= 500) return 100;
        if (score <= -500) return -100;
        return Number(score.toFixed(2));
    }

    async analyzeMoves(moveHistory, progressCallback) {
        const game = new Chess();
        const results = [];

        if (!Array.isArray(moveHistory) || moveHistory.length === 0) {
            return results;
        }

        for (let i = 0; i < moveHistory.length; i++) {
            const move = moveHistory[i];
            const notation = typeof move === 'string' ? move : (move && move.san);
            if (!notation) continue;

            const fenBefore = (move && move.fenBefore) || game.fen();
            const evalBefore = await this.getEvaluation(game, 3);
            const bestMoveBefore = evalBefore.bestMove;
            const scoreBefore = evalBefore.score;

            const played = game.move(notation);
            if (!played) continue;

            const evalAfter = await this.getEvaluation(game, 3);
            const scoreAfter = evalAfter.score;

            results.push({
                moveNumber: Math.floor(i / 2) + 1,
                player: played.color || (i % 2 === 0 ? 'w' : 'b'),
                notation: played.san,
                fenBefore,
                fenAfter: game.fen(),
                scoreBefore,
                scoreAfter,
                bestMoveBefore
            });

            if (progressCallback) progressCallback(i + 1, moveHistory.length);

            await new Promise(res => setTimeout(res, 0));
        }

        return results;
    }

    async getEvaluation(game, depth) {
        let bestMove = null;

        const minimax = (g, d, alpha, beta, isMaximizing) => {
            if (g.in_checkmate()) {
                return g.turn() === 'w' ? -(1000 + d) : (1000 + d);
            }
            if (g.in_draw() || g.in_stalemate() || g.in_threefold_repetition()) {
                return 0;
            }
            if (d === 0) {
                return this.quiesce(g, alpha, beta, isMaximizing);
            }

            const moves = g.moves({ verbose: true });
            moves.sort((a, b) => this.scoreMoveForOrdering(b) - this.scoreMoveForOrdering(a));

            if (isMaximizing) {
                let maxEval = -Infinity;
                for (const m of moves) {
                    g.move(m);
                    const ev = minimax(g, d - 1, alpha, beta, false);
                    g.undo();
                    if (ev > maxEval) {
                        maxEval = ev;
                        if (d === depth) bestMove = m.san;
                    }
                    alpha = Math.max(alpha, ev);
                    if (beta <= alpha) break;
                }
                return maxEval;
            } else {
                let minEval = Infinity;
                for (const m of moves) {
                    g.move(m);
                    const ev = minimax(g, d - 1, alpha, beta, true);
                    g.undo();
                    if (ev < minEval) {
                        minEval = ev;
                        if (d === depth) bestMove = m.san;
                    }
                    beta = Math.min(beta, ev);
                    if (beta <= alpha) break;
                }
                return minEval;
            }
        };

        const rawScore = minimax(game, depth, -Infinity, Infinity, game.turn() === 'w');
        return { score: this.normalizeScore(rawScore), bestMove };
    }

    quiesce(g, alpha, beta, isMaximizing) {
        const standPat = this.evaluator.evaluate(g);
        if (isMaximizing) {
            if (standPat >= beta) return beta;
            if (alpha < standPat) alpha = standPat;
        } else {
            if (standPat <= alpha) return alpha;
            if (beta > standPat) beta = standPat;
        }

        const moves = g.moves({ verbose: true }).filter(m => m.captured || m.promotion);
        moves.sort((a, b) => this.scoreMoveForOrdering(b) - this.scoreMoveForOrdering(a));

        if (isMaximizing) {
            for (const m of moves) {
                g.move(m);
                const score = this.quiesce(g, alpha, beta, false);
                g.undo();
                if (score >= beta) return beta;
                if (score > alpha) alpha = score;
            }
            return alpha;
        } else {
            for (const m of moves) {
                g.move(m);
                const score = this.quiesce(g, alpha, beta, true);
                g.undo();
                if (score <= alpha) return alpha;
                if (score < beta) beta = score;
            }
            return beta;
        }
    }
}
