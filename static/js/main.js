// --- Constants & Config ---
const API_BASE = '/api';
let timeSeriesChartInstance = null;
let regionBarChartInstance = null;
let regionPieChartInstance = null;
let predictionChartInstance = null;

// Professional SaaS Colors
const COLORS = {
    primary: '#0ea5e9',    // Sky 500
    primaryLight: 'rgba(14, 165, 233, 0.5)',
    primaryFade: 'rgba(14, 165, 233, 0.1)',
    secondary: '#64748b',  // Slate 500
    accent: '#ef4444',     // Red 500 (Deaths)
    success: '#10b981',    // Emerald 500 (Recovered)
    warning: '#f59e0b',    // Amber 500
    text: '#1e293b',       // Slate 800
    grid: '#e2e8f0'        // Slate 200
};

// Chart Default Config
Chart.defaults.color = COLORS.secondary;
Chart.defaults.borderColor = COLORS.grid;
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.scale.grid.display = true;

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadCountries();
    loadGlobalStats();
    initCharts();
    updateDate();
});

function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-US', options);
}

// --- Data Loading Functions ---

async function loadCountries() {
    try {
        const response = await fetch(`${API_BASE}/countries`);
        const countries = await response.json();
        const select = document.getElementById('country-select');
        countries.forEach(country => {
            const option = document.createElement('option');
            option.value = country;
            option.textContent = country;
            select.appendChild(option);
        });

        select.addEventListener('change', (e) => {
            const country = e.target.value;
            loadStatsForCountry(country);
        });
    } catch (error) {
        console.error('Error loading countries:', error);
    }
}

async function loadGlobalStats() {
    loadStatsForCountry('Global');
}

async function loadStatsForCountry(country) {
    loadTimeSeries(country);
    loadPrediction(country);

    if (country === 'Global') {
        const response = await fetch(`${API_BASE}/stats`);
        const data = await response.json();
        updateKPICards(data);
    }
}

function updateKPICards(data) {
    animateValue(document.getElementById('total-cases'), 0, data.confirmed, 800);
    animateValue(document.getElementById('total-deaths'), 0, data.deaths, 800);
    animateValue(document.getElementById('total-recovered'), 0, data.recovered, 800);
    animateValue(document.getElementById('total-active'), 0, data.active, 800);
}

function animateValue(obj, start, end, duration) {
    if (!end && end !== 0) { obj.innerText = '-'; return; }
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start).toLocaleString();
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// --- Chart Functions ---

async function loadTimeSeries(country) {
    const response = await fetch(`${API_BASE}/time-series?country=${country}`);
    const data = await response.json();

    // Fallback KPI update if not global
    if (country !== 'Global') {
        const lastIdx = data.confirmed.length - 1;
        updateKPICards({
            confirmed: data.confirmed[lastIdx],
            deaths: data.deaths[lastIdx],
            recovered: data.recovered[lastIdx],
            active: data.confirmed[lastIdx] - data.deaths[lastIdx] - data.recovered[lastIdx]
        });
    }

    const ctx = document.getElementById('timeSeriesChart').getContext('2d');

    // Smooth Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, COLORS.primaryLight);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    const config = {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Confirmed Cases',
                data: data.confirmed,
                borderColor: COLORS.primary,
                backgroundColor: gradient,
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: { boxWidth: 10, usePointStyle: true }
                },
                tooltip: {
                    backgroundColor: 'white',
                    titleColor: COLORS.text,
                    bodyColor: COLORS.secondary,
                    borderColor: COLORS.grid,
                    borderWidth: 1,
                    padding: 10,
                    boxPadding: 4
                }
            },
            scales: {
                y: {
                    grid: { borderDash: [4, 4] },
                    ticks: { color: COLORS.secondary }
                },
                x: {
                    grid: { display: false },
                    ticks: { maxTicksLimit: 8 }
                }
            }
        }
    };

    if (timeSeriesChartInstance) {
        timeSeriesChartInstance.destroy();
    }
    timeSeriesChartInstance = new Chart(ctx, config);
}

function updateChartType(type) {
    if (timeSeriesChartInstance) {
        timeSeriesChartInstance.config.type = type;
        timeSeriesChartInstance.update();
    }
}

// --- Regional & Prediction Charts ---

async function initCharts() {
    const response = await fetch(`${API_BASE}/regions`);
    const data = await response.json();

    // Bar Chart
    const ctxBar = document.getElementById('regionBarChart').getContext('2d');
    new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: data.regions,
            datasets: [{
                label: 'Cases',
                data: data.confirmed,
                backgroundColor: [
                    '#0ea5e9', // Sky 500
                    '#f59e0b', // Amber 500
                    '#10b981', // Emerald 500
                    '#6366f1', // Indigo 500
                    '#ef4444', // Red 500
                    '#8b5cf6', // Violet 500
                    '#ec4899', // Pink 500
                ],
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { grid: { borderDash: [4, 4] } }, x: { grid: { display: false } } }
        }
    });

    // Pie Chart
    const ctxPie = document.getElementById('regionPieChart').getContext('2d');
    new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: data.regions,
            datasets: [{
                data: data.confirmed,
                backgroundColor: [
                    '#0ea5e9', // Sky 500
                    '#f59e0b', // Amber 500
                    '#10b981', // Emerald 500
                    '#6366f1', // Indigo 500
                    '#ef4444', // Red 500
                    '#8b5cf6', // Violet 500
                    '#ec4899', // Pink 500
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' }
            },
            cutout: '70%'
        }
    });
}

async function loadPrediction(country) {
    const response = await fetch(`${API_BASE}/prediction?country=${country}`);
    const data = await response.json();

    if (!data.dates) return;

    const ctx = document.getElementById('predictionChart').getContext('2d');

    if (predictionChartInstance) predictionChartInstance.destroy();

    predictionChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Projected Trend',
                data: data.predicted_confirmed,
                borderColor: COLORS.warning,
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                borderDash: [5, 5],
                borderWidth: 2,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: 'white',
                pointBorderColor: COLORS.warning
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true }
            },
            scales: {
                y: { grid: { borderDash: [4, 4] } },
                x: { grid: { display: false } }
            }
        }
    });
}
