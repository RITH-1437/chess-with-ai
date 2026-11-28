const AnalysisGraph = {
    render: function(canvasId, moves) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || !Array.isArray(moves)) return;
        const ctx = canvas.getContext('2d');

        const labels = moves.map(m => m.moveNumber + (m.player === 'w' ? 'w' : 'b'));
        const rawScores = moves.map(m => Number(m.scoreAfter));
        const data = rawScores.map(score => {
            if (!Number.isFinite(score)) return 0;
            return Math.max(-12, Math.min(12, score));
        });

        if (window.analysisChart) {
            window.analysisChart.destroy();
        }

        if (typeof Chart !== 'undefined') {
            window.analysisChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Evaluation (+ White / - Black)',
                        data: data,
                        borderColor: '#38bdf8',
                        backgroundColor: 'rgba(56, 189, 248, 0.2)',
                        pointRadius: moves.length > 40 ? 1.5 : 3,
                        pointHoverRadius: 5,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.35
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: 'rgba(15, 23, 42, 0.94)',
                            titleColor: '#f8fafc',
                            bodyColor: '#e2e8f0',
                            borderColor: 'rgba(148, 163, 184, 0.28)',
                            borderWidth: 1,
                            callbacks: {
                                title: function(items) {
                                    if (!items || !items.length) return '';
                                    const idx = items[0].dataIndex;
                                    const move = moves[idx];
                                    const prefix = move.player === 'w' ? `${move.moveNumber}.` : `${move.moveNumber}...`;
                                    return `${prefix} ${move.notation || ''}`.trim();
                                },
                                label: function(context) {
                                    const raw = rawScores[context.dataIndex];
                                    if (!Number.isFinite(raw)) return 'Eval: 0.00';
                                    if (Math.abs(raw) >= 50) {
                                        return raw > 0 ? 'Eval: Mate (White)' : 'Eval: Mate (Black)';
                                    }
                                    return `Eval: ${raw > 0 ? '+' : ''}${raw.toFixed(2)}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: {
                                color: '#94a3b8',
                                maxRotation: 0,
                                autoSkip: true
                            },
                            grid: {
                                color: 'rgba(148, 163, 184, 0.14)'
                            }
                        },
                        y: {
                            suggestedMin: -10,
                            suggestedMax: 10,
                            ticks: {
                                color: '#94a3b8'
                            },
                            grid: {
                                color: function(context) {
                                    return context.tick && context.tick.value === 0
                                        ? 'rgba(226, 232, 240, 0.45)'
                                        : 'rgba(148, 163, 184, 0.14)';
                                },
                                lineWidth: function(context) {
                                    return context.tick && context.tick.value === 0 ? 1.5 : 1;
                                }
                            }
                        }
                    }
                }
            });
        }
    }
};
