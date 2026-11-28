const AccuracyCalculator = {
    calculate: function(moves) {
        if (!Array.isArray(moves) || moves.length === 0) {
            return { white: "100.0", black: "100.0" };
        }

        const clampScore = (val) => {
            const num = Number(val);
            if (!Number.isFinite(num)) return 0;
            return Math.max(-15, Math.min(15, num));
        };

        let wScore = 0;
        let bScore = 0;
        let wCount = 0;
        let bCount = 0;

        moves.forEach(m => {
            if (!m) return;

            const hasScores = Number.isFinite(Number(m.scoreBefore)) && Number.isFinite(Number(m.scoreAfter));
            let loss = 0;

            if (hasScores) {
                const before = clampScore(m.scoreBefore);
                const after = clampScore(m.scoreAfter);
                loss = m.player === 'w'
                    ? Math.max(0, before - after)
                    : Math.max(0, after - before);
            } else if (Number.isFinite(Number(m.diff))) {
                loss = Math.max(0, -Number(m.diff));
            } else if (m.classInfo && Number.isFinite(Number(m.classInfo.diff))) {
                loss = Math.max(0, -Number(m.classInfo.diff));
            }

            const rawAcc = 100 * Math.exp(-0.35 * loss);
            const acc = Math.min(100, Math.max(0, rawAcc));

            if (m.player === 'w') {
                wScore += acc;
                wCount++;
            } else if (m.player === 'b') {
                bScore += acc;
                bCount++;
            }
        });

        return {
            white: wCount > 0 ? (wScore / wCount).toFixed(1) : "100.0",
            black: bCount > 0 ? (bScore / bCount).toFixed(1) : "100.0"
        };
    }
};
