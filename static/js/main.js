document.addEventListener('DOMContentLoaded', () => {
    // --- Global Variables ---
    let timeSeriesChart = null;
    let regionBarChart = null;
    let regionPieChart = null;
    let predictionChart = null;
    const countrySelect = document.getElementById('country-select');

    // --- Navigation ---
    const navLinks = document.querySelectorAll('.nav-links li');
    const sections = document.querySelectorAll('.page-section');

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            // Remove active class
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // Add active class
            link.classList.add('active');
            const pageId = link.getAttribute('data-page');
            document.getElementById(`page-${pageId}`).classList.add('active');

            // Handle lazy loading or resizing for Prediction Chart
            if (pageId === 'predictions') {
                if (!predictionChart) {
                    loadPredictionData(countrySelect.value);
                } else {
                    // Update layout if it was hidden
                    setTimeout(() => predictionChart.resize(), 100);
                }
            }
        });
    });

    // --- Data Loading ---

    // Load Countries
    fetch('/api/countries')
        .then(response => response.json())
        .then(countries => {
            countries.forEach(country => {
                const option = document.createElement('option');
                option.value = country;
                option.textContent = country;
                countrySelect.appendChild(option);
            });
        });

    // Initial Load - Only load visible stuff
    loadGlobalStats();
    loadTimeSeries('Global');
    loadComparisonData();
    // We do NOT load predictionChart here to avoid hidden-canvas rendering issues.
    // It will be loaded when the user clicks the "Projections" tab.

    // Event Listener for Country Change
    countrySelect.addEventListener('change', (e) => {
        const country = e.target.value;
        loadTimeSeries(country);

        // Only update prediction/comparison if they are active or already initialized
        if (predictionChart) {
            loadPredictionData(country);
        }
    });

    // --- Functions ---

    function loadGlobalStats() {
        const currentDateElem = document.getElementById('current-date');
        const totalCasesElem = document.getElementById('total-cases');
        const totalDeathsElem = document.getElementById('total-deaths');
        const totalRecoveredElem = document.getElementById('total-recovered');
        const totalActiveElem = document.getElementById('total-active');

        fetch('/api/stats')
            .then(res => res.json())
            .then(data => {
                currentDateElem.textContent = `Dernière mise à jour : ${data.date}`;
                totalCasesElem.textContent = data.confirmed.toLocaleString();
                totalDeathsElem.textContent = data.deaths.toLocaleString();
                totalRecoveredElem.textContent = data.recovered.toLocaleString();
                totalActiveElem.textContent = data.active.toLocaleString();
            });
    }

    function loadTimeSeries(country) {
        fetch(`/api/time-series?country=${country}`)
            .then(res => res.json())
            .then(data => {
                const ctx = document.getElementById('timeSeriesChart').getContext('2d');

                if (timeSeriesChart) timeSeriesChart.destroy();

                timeSeriesChart = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: data.dates,
                        datasets: [
                            {
                                label: 'Cas Confirmés',
                                data: data.confirmed,
                                borderColor: '#4cc9f0',
                                backgroundColor: 'rgba(76, 201, 240, 0.1)',
                                tension: 0.4,
                                fill: true
                            },
                            {
                                label: 'Décès',
                                data: data.deaths,
                                borderColor: '#ef476f',
                                backgroundColor: 'rgba(239, 71, 111, 0.1)',
                                tension: 0.4,
                                fill: true
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { labels: { color: '#e0e0e0' } }
                        },
                        scales: {
                            x: { ticks: { color: '#a0a0a0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                            y: { ticks: { color: '#a0a0a0' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                        }
                    }
                });
            });
    }

    function loadComparisonData() {
        fetch('/api/regions')
            .then(res => res.json())
            .then(data => {
                // Bar Chart
                const ctxBar = document.getElementById('regionBarChart').getContext('2d');
                if (regionBarChart) regionBarChart.destroy();

                regionBarChart = new Chart(ctxBar, {
                    type: 'bar',
                    data: {
                        labels: data.regions,
                        datasets: [{
                            label: 'Cas par Région',
                            data: data.confirmed,
                            backgroundColor: ['#4cc9f0', '#4361ee', '#3a0ca3', '#7209b7', '#f72585'],
                            borderRadius: 10
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                            x: { ticks: { color: '#a0a0a0' }, grid: { display: false } },
                            y: { ticks: { color: '#a0a0a0' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                        }
                    }
                });

                // Pie Chart
                const ctxPie = document.getElementById('regionPieChart').getContext('2d');
                if (regionPieChart) regionPieChart.destroy();

                regionPieChart = new Chart(ctxPie, {
                    type: 'doughnut',
                    data: {
                        labels: data.regions,
                        datasets: [{
                            data: data.deaths,
                            backgroundColor: ['#4cc9f0', '#4361ee', '#3a0ca3', '#7209b7', '#f72585'],
                            borderWidth: 0
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: 'right', labels: { color: '#e0e0e0' } }
                        }
                    }
                });
            });
    }

    function loadPredictionData(country) {
        fetch(`/api/prediction?country=${country}`)
            .then(res => res.json())
            .then(data => {
                const ctx = document.getElementById('predictionChart').getContext('2d');
                if (predictionChart) predictionChart.destroy();

                if (!data.dates) {
                    console.log("No prediction data");
                    return;
                }

                predictionChart = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: data.dates,
                        datasets: [{
                            label: 'Projection : Nouveaux Cas (7 Jours)',
                            data: data.predicted_confirmed,
                            borderColor: '#ffd166',
                            borderDash: [5, 5],
                            backgroundColor: 'rgba(255, 209, 102, 0.1)',
                            fill: true,
                            tension: 0.4
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { labels: { color: '#e0e0e0' } } },
                        scales: {
                            x: { ticks: { color: '#a0a0a0' } },
                            y: { ticks: { color: '#a0a0a0' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                        }
                    }
                });
            });
    }

    // Expose function globally for the HTML button
    window.updateChartType = function (type) {
        if (timeSeriesChart) {
            const config = timeSeriesChart.config;
            config.type = type;
            timeSeriesChart.update();
        }
    };
});
