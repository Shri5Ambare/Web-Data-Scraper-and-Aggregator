const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 5000;
const STATIC_DIR = path.join(__dirname, 'static');

// Scraper state
let status = 'idle';
let stopRequested = false;
let records = [];
let logs = [];
let stats = {
    total_urls_discovered: 0,
    urls_scraped: 0,
    records_extracted: 0,
    success_rate: 100.0,
    errors_encountered: 0,
    retries_count: 0,
    start_time: null,
    elapsed_time: 0.0,
    current_action: "Ready to start"
};

let scrapeInterval = null;

// Mock Data
const mockCategories = ["Technology", "Healthcare", "Finance", "Education", "Energy", "Real Estate", "Retail"];
const mockLocations = ["New York, NY", "San Francisco, CA", "Seattle, WA", "Austin, TX", "Chicago, IL", "Boston, MA", "London, UK", "Berlin, DE", "Tokyo, JP"];
const mockCompanySuffixes = ["Solutions", "Technologies", "Group", "Labs", "Partners", "Global", "Systems", "Health", "Capital"];
const mockCompanyPrefixes = ["Apex", "Quantum", "Synergy", "Vertex", "BlueSky", "Nova", "Integra", "Echelon", "Catalyst", "Aether", "Horizon"];
const mockDomains = [".com", ".io", ".tech", ".co", ".net"];
const mockDescriptions = [
    "Leading provider of innovative enterprise software and cloud consulting.",
    "Pioneering next-generation patient care solutions and biotech analytics.",
    "Decentralized finance systems, asset management, and risk analysis platforms.",
    "Interactive digital learning environments and curriculum management software.",
    "Eco-friendly solar grid architectures and sustainable smart battery storage.",
    "AI-driven commercial real estate listing and valuation engine.",
    "Omnichannel retail logistics, inventory automation, and recommendation systems."
];

function logMessage(message, level = 'INFO') {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const formatted = `[${timestamp}] [${level}] ${message}`;
    logs.push(formatted);
    if (logs.length > 1000) logs.shift();
    console.log(formatted);
}

function updateElapsedTime() {
    if (stats.start_time) {
        stats.elapsed_time = Math.round(((Date.now() - stats.start_time) / 1000) * 10) / 10;
    }
}

// Reset stats
function resetStats() {
    status = 'scraping';
    stopRequested = false;
    records = [];
    logs = [];
    stats = {
        total_urls_discovered: 0,
        urls_scraped: 0,
        records_extracted: 0,
        success_rate: 100.0,
        errors_encountered: 0,
        retries_count: 0,
        start_time: Date.now(),
        elapsed_time: 0.0,
        current_action: "Initializing connections..."
    };
    logMessage("Starting Scraper in Node-Fallback MOCK mode.", "INFO");
}

// Simulated Scrape logic using interval
function runScrape(config) {
    resetStats();
    
    const maxRecs = parseInt(config.max_records) || 100;
    const delay = (parseFloat(config.request_delay) || 0.3) * 1000;
    const maxRetries = parseInt(config.retries) || 3;
    
    let currentStep = 0;
    let categoriesList = [...mockCategories].sort(() => 0.5 - Math.random());
    stats.total_urls_discovered = categoriesList.length;
    
    logMessage(`Accessing main directory homepage...`, "INFO");
    logMessage(`Discovered ${categoriesList.length} category indexes on home directory.`, "INFO");
    
    let currentCategoryIndex = 0;
    let companyList = [];
    let currentCompanyIndex = 0;
    
    function step() {
        if (stopRequested) {
            status = 'stopped';
            stats.current_action = "Stopped by user";
            logMessage("Cancellation requested. Stopping scraper gracefully...", "WARNING");
            clearInterval(scrapeInterval);
            return;
        }
        
        updateElapsedTime();
        
        if (records.length >= maxRecs) {
            status = 'completed';
            stats.current_action = "Completed successfully";
            logMessage(`Reached requested limit of ${maxRecs} records.`, "INFO");
            logMessage("Scraping completed successfully.", "INFO");
            clearInterval(scrapeInterval);
            return;
        }
        
        // If we don't have a company list, load the next category
        if (companyList.length === 0 || currentCompanyIndex >= companyList.length) {
            if (currentCategoryIndex >= categoriesList.length) {
                status = 'completed';
                stats.current_action = "Completed successfully";
                logMessage("Scraping completed successfully.", "INFO");
                clearInterval(scrapeInterval);
                return;
            }
            
            const category = categoriesList[currentCategoryIndex];
            stats.current_action = `Scraping category: ${category}`;
            logMessage(`Navigating to category list: ${category} (URL: /category/${category.toLowerCase()})`, "INFO");
            stats.urls_scraped++;
            
            // Emulate loading AJAX scroll pages
            logMessage(`Loading company list on page for ${category}... Emulating infinite scroll.`, "INFO");
            
            // Create companies for this category
            const count = Math.floor(Math.random() * 8) + 8;
            companyList = [];
            for (let i = 0; i < count; i++) {
                const prefix = mockCompanyPrefixes[Math.floor(Math.random() * mockCompanyPrefixes.length)];
                const suffix = mockCompanySuffixes[Math.floor(Math.random() * mockCompanySuffixes.length)];
                companyList.push(`${prefix} ${suffix}`);
            }
            // deduplicate
            companyList = [...new Set(companyList)];
            stats.total_urls_discovered += companyList.length;
            logMessage(`Found ${companyList.length} company detail links inside category '${category}'.`, "INFO");
            
            currentCategoryIndex++;
            currentCompanyIndex = 0;
            return;
        }
        
        // Scrape company detail page
        const company = companyList[currentCompanyIndex];
        const category = categoriesList[currentCategoryIndex - 1];
        stats.current_action = `[${category}] Scraping company: ${company}`;
        
        const companySlug = company.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const detailUrl = `/company/${category.toLowerCase()}/${companySlug}`;
        logMessage(`Fetching details for ${company} at ${detailUrl}...`, "INFO");
        
        // Emulate transient error
        if (Math.random() < 0.1) {
            stats.errors_encountered++;
            stats.retries_count++;
            logMessage(`Temporary HTTP 503 error fetching ${company}. Attempt 1/${maxRetries}. Retrying...`, "WARNING");
            // In mock, we succeed on next run, so just log retry and proceed
        }
        
        // Record extraction
        let rating = Math.round((Math.random() * 2.5 + 2.5) * 10) / 10;
        if (Math.random() < 0.05) rating = "";
        
        const employees = [10, 50, 150, 500, 2000, 10000][Math.floor(Math.random() * 6)];
        const founded = Math.floor(Math.random() * 30) + 1995;
        const revenue = `$${Math.floor(Math.random() * 950) + 1}M`;
        const domain = mockDomains[Math.floor(Math.random() * mockDomains.length)];
        const email = `contact@${companySlug.replace(/-/g, '')}${domain}`;
        const website = `https://www.${companySlug.replace(/-/g, '')}${domain}`;
        const location = mockLocations[Math.floor(Math.random() * mockLocations.length)];
        const description = mockDescriptions[Math.floor(Math.random() * mockDescriptions.length)];
        
        const record = {
            company_name: company,
            category: category,
            rating: rating,
            employees: employees,
            founded_year: founded,
            revenue: revenue,
            location: location,
            description: description,
            email: email,
            website: website,
            scrape_timestamp: new Date().toISOString()
        };
        
        records.push(record);
        stats.records_extracted = records.length;
        stats.urls_scraped++;
        
        // deduplicate occasionally using standard JS logic
        const seen = new Set();
        records = records.filter(item => {
            const k = item.company_name;
            return seen.has(k) ? false : seen.add(k);
        });
        stats.records_extracted = records.length;
        
        const totalAttempts = stats.urls_scraped + stats.errors_encountered;
        stats.success_rate = totalAttempts > 0 ? Math.round((stats.urls_scraped / totalAttempts) * 100 * 10) / 10 : 100.0;
        
        if (records.length % 5 === 0) {
            const progress = Math.round((records.length / maxRecs) * 100);
            logMessage(`Scraped ${records.length}/${maxRecs} records. Progress: ${progress}%`, "INFO");
        }
        
        currentCompanyIndex++;
    }
    
    scrapeInterval = setInterval(step, delay);
}

// Convert JSON to CSV helper
function convertToCSV(objArray) {
    if (objArray.length === 0) return '';
    const array = typeof objArray !== 'object' ? JSON.parse(objArray) : objArray;
    let str = '';
    const headers = Object.keys(array[0]);
    str += headers.join(',') + '\r\n';
    
    for (let i = 0; i < array.length; i++) {
        let line = '';
        for (let index in array[i]) {
            if (line !== '') line += ',';
            // Wrap in quotes to avoid CSV delimiter conflicts
            line += `"${String(array[i][index]).replace(/"/g, '""')}"`;
        }
        str += line + '\r\n';
    }
    return str;
}

// HTTP Server
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    
    // API Route Handlers
    if (pathname === '/api/status' && req.method === 'GET') {
        updateElapsedTime();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: status,
            stats: stats,
            logs: logs.slice(-100),
            records_count: records.length
        }));
        return;
    }
    
    if (pathname === '/api/start' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            const config = JSON.parse(body || '{}');
            if (status === 'scraping') {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: "Scraper is already running" }));
            } else {
                runScrape(config);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: "Scraper started successfully", status: status }));
            }
        });
        return;
    }
    
    if (pathname === '/api/stop' && req.method === 'POST') {
        if (status !== 'scraping') {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: "No scraper task is currently active" }));
        } else {
            stopRequested = true;
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ message: "Stop signal sent to scraper thread" }));
        }
        return;
    }
    
    if (pathname === '/api/data' && req.method === 'GET') {
        const format = parsedUrl.query.format || 'json';
        if (format === 'csv') {
            const csv = convertToCSV(records);
            res.writeHead(200, {
                'Content-Type': 'text/csv',
                'Content-disposition': 'attachment; filename=scraped_dataset.csv'
            });
            res.end(csv);
        } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(records));
        }
        return;
    }
    
    // Serve Static Files
    let cleanPathname = pathname === '/' ? 'index.html' : pathname;
    if (cleanPathname.startsWith('/static/')) {
        cleanPathname = cleanPathname.substring(8); // Strip '/static/' prefix
    }
    let filePath = path.join(STATIC_DIR, cleanPathname);
    
    // Security check: ensure path is within static directory
    if (!filePath.startsWith(STATIC_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
    }
    
    const ext = path.extname(filePath);
    let contentType = 'text/html';
    
    switch (ext) {
        case '.css': contentType = 'text/css'; break;
        case '.js': contentType = 'text/javascript'; break;
        case '.json': contentType = 'application/json'; break;
        case '.png': contentType = 'image/png'; break;
        case '.jpg': contentType = 'image/jpeg'; break;
    }
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found');
            } else {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Internal Server Error: ' + err.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, '0.0.0.0', () => {
    console.log("--------------------------------------------------");
    console.log(` Web Data Scraper & Aggregator Node Server Online`);
    console.log(` Running at http://0.0.0.0:${PORT}/`);
    console.log("--------------------------------------------------");
});
