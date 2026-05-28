# 🚀 ApexScrape Pro - Hierarchical Web Data Scraper & Aggregator

**ApexScrape Pro** is an enterprise-grade web scraping and data aggregation suite. It combines a robust Python-based crawling engine with an ultra-premium, real-time dashboard UI. 

The application is built to handle complex, multi-level hierarchical sites (Categories ➔ Companies ➔ Detail Pages) and provides advanced features like AJAX rendering, rate-limiting delays, automatic retry logic, and built-in data normalization using Pandas.

---

## 🌐 Live Deployment & Repository

*   **Live App Dashboard**: **[web-data-scraper-and-aggregator-production.up.railway.app](https://web-data-scraper-and-aggregator-production.up.railway.app)**
*   **GitHub Repository**: **[github.com/Shri5Ambare/Web-Data-Scraper-and-Aggregator](https://github.com/Shri5Ambare/Web-Data-Scraper-and-Aggregator)**

---

## 📸 Dashboard Preview

The dashboard features a futuristic, dark space-themed interface with:
*   **Configuration Hub**: Full control over crawl modes, limits, delays, and rendering engines.
*   **Operations Center**: Real-time progress bars, success rate dials, and elapsed time counters.
*   **Live Console Log**: Monospaced terminal output displaying crawl steps, retries, and errors with live search filter.
*   **Real-time Analytics**: Visual representation of category distributions via Chart.js.
*   **Normalized Database Grid**: A searchable database view of extracted records with CSV/JSON exports.

---

## 🛠️ Technology Stack

*   **Scraper Engine**: Python 3, BeautifulSoup 4, Selenium Web Driver, Pandas, Requests.
*   **Dashboard Frontend**: HTML5, Vanilla CSS3 (Glassmorphism, custom grids, neon visual tokens), Javascript (ES6), Chart.js (CDN).
*   **API Web Services**: Python Flask & Node.js (pure, zero-dependency server option).

---

## ✨ Features

1.  **Multi-Level Crawling Queue**: Recursively discovers category listing index pages, harvests target company links, and fetches detail page elements.
2.  **AJAX & Infinite Scroll Support**: Emulates browser viewport scrolls and AJAX calls (using Selenium or request latency emulation).
3.  **Transient Error Recovery**: Built-in automatic retry policies that back off and try again on HTTP request failures.
4.  **Pandas Data Sanitization & Normalization**:
    *   Automatic deduplication by company identity.
    *   Regex validation for emails.
    *   Value range enforcement (star ratings bounds, numeric conversions).
    *   Formatting standardizations for location, revenue, and missing parameters.
5.  **Multi-Runtime Server Support**: Includes both a Flask (`app.py`) backend and a zero-dependency Node.js (`server.js`) runner utility so you can run the dashboard out-of-the-box on systems without Python preinstalled.

---

## 📁 Repository Structure

```text
├── static/
│   ├── index.html        # Dashboard HTML interface
│   ├── styles.css        # Premium dark-theme layout stylesheet
│   └── app.js            # Client-side API coordinator & UI controller
├── scraper.py            # Scraping engine & Pandas cleaning pipelines
├── app.py                # Python Flask server API
├── server.js             # Zero-dependency Node.js fallback server
└── README.md             # Project documentation
```

---

## 🚀 Installation & Running

### Option A: Run immediately using Node.js (Recommended for instant testing)

If you don't have Python configured in your environment path, you can run the dashboard instantly using Node:

1.  Open your terminal inside the repository folder.
2.  Start the local server:
    ```bash
    node server.js
    ```
3.  Open your browser and navigate to: **[http://127.0.0.1:5000/](http://127.0.0.1:5000/)**

### Option B: Run using Python & Flask

1.  Install the required Python packages:
    ```bash
    pip install Flask pandas beautifulsoup4 requests selenium
    ```
2.  Start the Flask API web server:
    ```bash
    python app.py
    ```
3.  Open your browser and navigate to: **[http://127.0.0.1:5000/](http://127.0.0.1:5000/)**

---

## 📈 Demo Mode vs Live Mode

*   **Simulated Directory (Demo)**: Runs a high-speed simulated scrape that showcases all dashboard features (logs, errors, category distributions, deduplication steps, and table records) without making requests to external sites.
*   **Live Web Crawler**: Enter a starting entry URL, and the engine will recursively crawl, clean, and aggregate anchor link sub-pages.
