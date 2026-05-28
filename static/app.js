document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const form = document.getElementById("scraper-config-form");
    const targetMode = document.getElementById("target-mode");
    const urlConfigGroup = document.getElementById("url-config-group");
    const startUrl = document.getElementById("start-url");
    const maxRecords = document.getElementById("max-records");
    const requestDelay = document.getElementById("request-delay");
    const useSelenium = document.getElementById("use-selenium");
    const retries = document.getElementById("retries");
    
    const btnStart = document.getElementById("btn-start");
    const btnStop = document.getElementById("btn-stop");
    const btnClearLogs = document.getElementById("btn-clear-logs");
    
    const statusPulse = document.getElementById("status-pulse");
    const statusText = document.getElementById("status-text");
    
    const metricDiscovered = document.getElementById("metric-discovered");
    const metricScraped = document.getElementById("metric-scraped");
    const metricRecords = document.getElementById("metric-records");
    const metricSuccess = document.getElementById("metric-success");
    const metricErrors = document.getElementById("metric-errors");
    const metricTime = document.getElementById("metric-time");
    
    const terminalConsole = document.getElementById("terminal-console");
    const logFilter = document.getElementById("log-filter");
    
    const tableSearch = document.getElementById("table-search");
    const btnExportCsv = document.getElementById("btn-export-csv");
    const btnExportJson = document.getElementById("btn-export-json");
    const datasetTableBody = document.getElementById("dataset-table-body");
    
    // Application State
    let scraperStatus = "idle";
    let pollInterval = null;
    let categoryChart = null;
    let fullDataset = [];
    let displayedLogs = [];
    
    // Toggle Live Mode Inputs
    targetMode.addEventListener("change", () => {
        if (targetMode.value === "live") {
            urlConfigGroup.classList.remove("hidden");
        } else {
            urlConfigGroup.classList.add("hidden");
        }
    });
    
    // Initialize Chart.js
    function initChart() {
        if (typeof Chart === 'undefined') {
            console.warn("Chart.js was not loaded. Chart visualizer will be disabled.");
            const container = document.querySelector('.chart-container');
            if (container) {
                container.innerHTML = '<div style="display:flex; justify-content:center; align-items:center; height:100%; color:var(--text-secondary); text-align:center; padding: 20px;">Chart.js could not be loaded from CDN. Interactive chart visualization disabled.</div>';
            }
            return;
        }
        const ctx = document.getElementById('categoryChart').getContext('2d');
        categoryChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Extracted Companies by Category',
                    data: [],
                    backgroundColor: [
                        'rgba(0, 242, 254, 0.45)',
                        'rgba(79, 172, 254, 0.45)',
                        'rgba(127, 0, 255, 0.45)',
                        'rgba(0, 255, 135, 0.45)',
                        'rgba(255, 51, 102, 0.45)',
                        'rgba(245, 158, 11, 0.45)'
                    ],
                    borderColor: [
                        '#00f2fe',
                        '#4facfe',
                        '#7f00ff',
                        '#00ff87',
                        '#ff3366',
                        '#f59e0b'
                    ],
                    borderWidth: 1.5,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.04)'
                        },
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                family: 'Outfit',
                                size: 10
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.04)'
                        },
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                family: 'Outfit',
                                size: 10
                            },
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }
    
    // Update Chart with Category breakdown
    function updateChart(records) {
        if (!categoryChart) return;
        
        const counts = {};
        records.forEach(rec => {
            const cat = rec.category || "Unknown";
            counts[cat] = (counts[cat] || 0) + 1;
        });
        
        const sortedCategories = Object.keys(counts).sort();
        const data = sortedCategories.map(cat => counts[cat]);
        
        categoryChart.data.labels = sortedCategories;
        categoryChart.data.datasets[0].data = data;
        categoryChart.update();
    }
    
    // Format status labels
    function updateStatusUI(status, currentAction) {
        scraperStatus = status;
        
        // Update Pulse indicator classes
        statusPulse.className = "pulse-dot";
        statusPulse.classList.add(status);
        
        let label = "System Idle";
        if (status === "scraping") {
            label = currentAction ? `Running: ${currentAction}` : "Scraping Data...";
            btnStart.disabled = true;
            btnStop.disabled = false;
        } else {
            btnStart.disabled = false;
            btnStop.disabled = true;
            if (status === "completed") label = "Completed";
            else if (status === "stopped") label = "Stopped";
            else if (status === "failed") label = "Failed";
        }
        
        statusText.textContent = label;
    }
    
    // Parse console lines and append classes
    function appendTerminalLogs(logs) {
        logs.forEach(log => {
            if (displayedLogs.includes(log)) return; // prevent duplications
            displayedLogs.push(log);
            
            const lineEl = document.createElement("div");
            lineEl.className = "terminal-line";
            
            // Deduce style class
            if (log.includes("[ERROR]")) lineEl.classList.add("error-line");
            else if (log.includes("[WARNING]")) lineEl.classList.add("warning-line");
            else if (log.includes("[CRITICAL]")) lineEl.classList.add("critical-line");
            else if (log.includes("[DEBUG]")) lineEl.classList.add("debug-line");
            else if (log.includes("[INFO]")) lineEl.classList.add("info-line");
            else lineEl.classList.add("system-line");
            
            lineEl.textContent = log;
            terminalConsole.appendChild(lineEl);
        });
        
        // Auto scroll to bottom
        terminalConsole.scrollTop = terminalConsole.scrollHeight;
        applyLogFiltering();
    }
    
    // Apply client-side logs filtering
    function applyLogFiltering() {
        const query = logFilter.value.toLowerCase().trim();
        const lines = terminalConsole.getElementsByClassName("terminal-line");
        for (let line of lines) {
            if (!query || line.textContent.toLowerCase().includes(query)) {
                line.style.display = "block";
            } else {
                line.style.display = "none";
            }
        }
    }
    
    logFilter.addEventListener("input", applyLogFiltering);
    
    // Clear terminal console logs
    btnClearLogs.addEventListener("click", () => {
        terminalConsole.innerHTML = "";
        displayedLogs = [];
        const clearNotice = document.createElement("div");
        clearNotice.className = "terminal-line system-line";
        clearNotice.textContent = `[SYSTEM] Terminal cleared at ${new Date().toLocaleTimeString()}`;
        terminalConsole.appendChild(clearNotice);
    });
    
    // Render Dataset Table
    function renderTable(records) {
        if (!records || records.length === 0) {
            datasetTableBody.innerHTML = `
                <tr class="empty-row">
                    <td colspan="7">No records extracted yet. Configure settings and launch the scraper.</td>
                </tr>
            `;
            btnExportCsv.disabled = true;
            btnExportJson.disabled = true;
            return;
        }
        
        btnExportCsv.disabled = false;
        btnExportJson.disabled = false;
        
        const searchQuery = tableSearch.value.toLowerCase().trim();
        let filtered = records;
        
        if (searchQuery) {
            filtered = records.filter(rec => {
                return (
                    rec.company_name.toLowerCase().includes(searchQuery) ||
                    (rec.category && rec.category.toLowerCase().includes(searchQuery)) ||
                    (rec.location && rec.location.toLowerCase().includes(searchQuery)) ||
                    (rec.email && rec.email.toLowerCase().includes(searchQuery))
                );
            });
        }
        
        if (filtered.length === 0) {
            datasetTableBody.innerHTML = `
                <tr class="empty-row">
                    <td colspan="7">No matching records found for "${searchQuery}".</td>
                </tr>
            `;
            return;
        }
        
        datasetTableBody.innerHTML = "";
        
        filtered.forEach(rec => {
            const tr = document.createElement("tr");
            
            // Rating class check
            const ratingVal = parseFloat(rec.rating) || 0.0;
            const ratingClass = ratingVal < 3.5 && ratingVal > 0 ? "rating-badge low" : "rating-badge";
            const ratingBadge = ratingVal > 0 ? `<span class="${ratingClass}">${ratingVal} ★</span>` : "N/A";
            
            const websiteText = rec.website && rec.website !== "N/A" ? 
                `<a href="${rec.website}" target="_blank" class="table-link">${rec.website.substring(0, 30)}...</a>` : "N/A";
                
            tr.innerHTML = `
                <td><strong>${rec.company_name}</strong></td>
                <td>${rec.category || 'N/A'}</td>
                <td>${ratingBadge}</td>
                <td>${rec.employees || 'N/A'}</td>
                <td>${rec.location || 'N/A'}</td>
                <td>${rec.email || 'N/A'}</td>
                <td>${websiteText}</td>
            `;
            
            datasetTableBody.appendChild(tr);
        });
    }
    
    tableSearch.addEventListener("input", () => {
        renderTable(fullDataset);
    });
    
    // Poll Status Function
    async function pollStatus() {
        try {
            const res = await fetch("/api/status");
            if (!res.ok) throw new Error("Status endpoint unavailable");
            const data = await res.json();
            
            // Update stats indicators
            metricDiscovered.textContent = data.stats.total_urls_discovered;
            metricScraped.textContent = data.stats.urls_scraped;
            metricRecords.textContent = data.records_count;
            metricSuccess.textContent = `${data.stats.success_rate}%`;
            metricErrors.textContent = data.stats.errors_encountered;
            metricTime.textContent = `${data.stats.elapsed_time}s`;
            
            updateStatusUI(data.status, data.stats.current_action);
            
            if (data.logs && data.logs.length > 0) {
                appendTerminalLogs(data.logs);
            }
            
            // Fetch updated database if record counts change
            if (data.records_count !== fullDataset.length) {
                fetchFullDataset();
            }
            
            // Stop polling if completed / stopped / failed
            if (data.status !== "scraping" && data.status !== "idle") {
                clearInterval(pollInterval);
                pollInterval = null;
                // Double check final dataset fetch
                fetchFullDataset();
            }
            
        } catch (err) {
            console.error("Error polling scraper status: ", err);
        }
    }
    
    // Retrieve full dataset
    async function fetchFullDataset() {
        try {
            const res = await fetch("/api/data");
            if (!res.ok) throw new Error("Dataset API failed");
            fullDataset = await res.json();
            renderTable(fullDataset);
            updateChart(fullDataset);
        } catch (err) {
            console.error("Failed to load full dataset: ", err);
        }
    }
    
    // Form submit - Start Scraper
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        if (scraperStatus === "scraping") return;
        
        const payload = {
            target_mode: targetMode.value,
            start_url: startUrl.value,
            max_records: parseInt(maxRecords.value, 10),
            request_delay: parseFloat(requestDelay.value),
            use_selenium: useSelenium.checked,
            retries: parseInt(retries.value, 10)
        };
        
        // Log clean trigger
        terminalConsole.innerHTML = "";
        displayedLogs = [];
        const launchLine = document.createElement("div");
        launchLine.className = "terminal-line system-line";
        launchLine.textContent = `[SYSTEM] Launching ApexScrape engine...`;
        terminalConsole.appendChild(launchLine);
        
        try {
            const res = await fetch("/api/start", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Failed to start scraping engine");
            }
            
            const data = await res.json();
            updateStatusUI(data.status, "Launching background worker...");
            
            // Set polling interval
            if (pollInterval) clearInterval(pollInterval);
            pollInterval = setInterval(pollStatus, 1000);
            
        } catch (err) {
            const errLine = document.createElement("div");
            errLine.className = "terminal-line error-line";
            errLine.textContent = `[CRITICAL] Engine launch failed: ${err.message}`;
            terminalConsole.appendChild(errLine);
        }
    });
    
    // Stop Button click
    btnStop.addEventListener("click", async () => {
        if (scraperStatus !== "scraping") return;
        
        try {
            const res = await fetch("/api/stop", { method: "POST" });
            if (!res.ok) throw new Error("Stop request failed");
            
            const stopLine = document.createElement("div");
            stopLine.className = "terminal-line warning-line";
            stopLine.textContent = `[SYSTEM] Manual cancellation command dispatched. Waiting for worker to finish...`;
            terminalConsole.appendChild(stopLine);
            
        } catch (err) {
            console.error("Error stopping engine:", err);
        }
    });
    
    // CSV Export trigger
    btnExportCsv.addEventListener("click", () => {
        window.open("/api/data?format=csv", "_blank");
    });
    
    // JSON Export trigger
    btnExportJson.addEventListener("click", () => {
        // Direct download using clientside generator to prevent server download prompts if configured
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullDataset, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "apexscrape_dataset.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });
    
    // Initialize chart and verify current status immediately
    initChart();
    pollStatus();
    
    // Fallback periodic poll if status changes outside of this interface
    setInterval(() => {
        if (scraperStatus !== "scraping") {
            pollStatus();
        }
    }, 5000);
});
