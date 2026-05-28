import os
import time
import random
import re
import traceback
import json
import queue
from datetime import datetime
import urllib.parse

# Import required libraries with graceful fallback/mock logging
try:
    import pandas as pd
except ImportError:
    pd = None

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    requests = None
    BeautifulSoup = None

try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    from selenium.webdriver.chrome.options import Options
except ImportError:
    webdriver = None


class ScrapingEngine:
    def __init__(self, config=None):
        """
        config: dict containing parameters:
            - target_mode: 'mock' or 'live'
            - start_url: str
            - max_records: int
            - request_delay: float
            - retries: int
            - use_selenium: bool
        """
        self.config = config or {}
        self.target_mode = self.config.get('target_mode', 'mock')
        self.start_url = self.config.get('start_url', '')
        self.max_records = int(self.config.get('max_records', 100))
        self.request_delay = float(self.config.get('request_delay', 0.5))
        self.max_retries = int(self.config.get('retries', 3))
        self.use_selenium = self.config.get('use_selenium', False)
        
        self.status = "idle"  # idle, scraping, completed, stopped, failed
        self.records = []
        self.logs = []
        self.stats = {
            "total_urls_discovered": 0,
            "urls_scraped": 0,
            "records_extracted": 0,
            "success_rate": 100.0,
            "errors_encountered": 0,
            "retries_count": 0,
            "start_time": None,
            "end_time": None,
            "elapsed_time": 0.0,
            "current_action": "Ready to start"
        }
        self.stop_requested = False
        
        # Mock content definitions
        self.mock_categories = ["Technology", "Healthcare", "Finance", "Education", "Energy", "Real Estate", "Retail"]
        self.mock_locations = ["New York, NY", "San Francisco, CA", "Seattle, WA", "Austin, TX", "Chicago, IL", "Boston, MA", "London, UK", "Berlin, DE", "Tokyo, JP"]
        self.mock_company_suffixes = ["Solutions", "Technologies", "Group", "Labs", "Partners", "Global", "Systems", "Health", "Capital"]
        self.mock_company_prefixes = ["Apex", "Quantum", "Synergy", "Vertex", "BlueSky", "Nova", "Integra", "Echelon", "Catalyst", "Aether", "Horizon"]
        self.mock_domains = [".com", ".io", ".tech", ".co", ".net"]
        self.mock_descriptions = [
            "Leading provider of innovative enterprise software and cloud consulting.",
            "Pioneering next-generation patient care solutions and biotech analytics.",
            "Decentralized finance systems, asset management, and risk analysis platforms.",
            "Interactive digital learning environments and curriculum management software.",
            "Eco-friendly solar grid architectures and sustainable smart battery storage.",
            "AI-driven commercial real estate listing and valuation engine.",
            "Omnichannel retail logistics, inventory automation, and recommendation systems."
        ]

    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        formatted_message = f"[{timestamp}] [{level}] {message}"
        self.logs.append(formatted_message)
        # Keep logs under a reasonable size (e.g., last 1000 logs)
        if len(self.logs) > 1000:
            self.logs.pop(0)
        print(formatted_message)

    def update_elapsed_time(self):
        if self.stats["start_time"]:
            delta = datetime.now() - self.stats["start_time"]
            self.stats["elapsed_time"] = round(delta.total_seconds(), 2)

    def cancel(self):
        self.stop_requested = True
        self.log("Cancellation requested. Stopping scraper gracefully...", "WARNING")
        self.status = "stopped"
        self.stats["current_action"] = "Stopped by user"
        self.stats["end_time"] = datetime.now()

    def run(self):
        self.status = "scraping"
        self.stop_requested = False
        self.stats["start_time"] = datetime.now()
        self.stats["end_time"] = None
        self.stats["elapsed_time"] = 0.0
        self.stats["total_urls_discovered"] = 0
        self.stats["urls_scraped"] = 0
        self.stats["records_extracted"] = 0
        self.stats["errors_encountered"] = 0
        self.stats["retries_count"] = 0
        self.records = []
        
        self.log(f"Starting Scraper in {self.target_mode.upper()} mode.", "INFO")
        
        try:
            if self.target_mode == "mock":
                self.run_mock_scraper()
            else:
                self.run_live_scraper()
        except Exception as e:
            self.status = "failed"
            self.stats["current_action"] = f"Failed: {str(e)}"
            self.log(f"Scraper encountered a critical error: {str(e)}", "CRITICAL")
            self.log(traceback.format_exc(), "DEBUG")
        finally:
            if not self.stop_requested and self.status == "scraping":
                self.status = "completed"
                self.stats["current_action"] = "Completed successfully"
                self.log("Scraping completed successfully.", "INFO")
            
            self.stats["end_time"] = datetime.now()
            self.update_elapsed_time()
            self.perform_post_scrape_normalization()

    def run_mock_scraper(self):
        """
        Simulates a multi-level hierarchical scrape:
        Categories -> Companies List -> Detail Page fetch.
        Includes simulated retries, infinite scrolls, and page rendering delays.
        """
        self.stats["current_action"] = "Discovering categories..."
        self.log("Accessing main directory homepage...", "INFO")
        time.sleep(1.0)
        
        # Stage 1: Categories discovery
        discovered_categories = random.sample(self.mock_categories, k=len(self.mock_categories))
        self.stats["total_urls_discovered"] = len(discovered_categories)
        self.log(f"Discovered {len(discovered_categories)} category indexes on home directory.", "INFO")
        
        # Emulate category iteration
        for cat_index, category in enumerate(discovered_categories):
            if self.stop_requested:
                return
            
            self.update_elapsed_time()
            self.stats["current_action"] = f"Scraping category: {category}"
            self.log(f"Navigating to category list: {category} (URL: /category/{category.lower()})", "INFO")
            
            # Simulate network latency
            time.sleep(self.request_delay)
            self.stats["urls_scraped"] += 1
            
            # Emulate loading list of companies within the category
            # Let's say each category page has dynamic ajax list loading, requiring scrolling
            self.log(f"Loading company list on page for {category}... Emulating infinite scroll.", "INFO")
            scroll_count = random.randint(1, 3)
            for scroll in range(scroll_count):
                if self.stop_requested:
                    return
                time.sleep(0.3)
                self.log(f"Scrolled category page. Loaded AJAX page chunk {scroll+1}.", "INFO")
            
            # Generate company list for this category
            num_companies = random.randint(8, 15)
            company_names = []
            for _ in range(num_companies):
                name = f"{random.choice(self.mock_company_prefixes)} {random.choice(self.mock_company_suffixes)}"
                company_names.append(name)
            
            # Deduplicate company names list
            company_names = list(set(company_names))
            self.stats["total_urls_discovered"] += len(company_names)
            self.log(f"Found {len(company_names)} company detail links inside category '{category}'.", "INFO")
            
            # Stage 2: Companies details fetch
            for comp_index, company in enumerate(company_names):
                if self.stop_requested:
                    return
                
                # Check maximum records limit
                if len(self.records) >= self.max_records:
                    self.log(f"Reached requested limit of {self.max_records} records.", "INFO")
                    return
                
                self.update_elapsed_time()
                self.stats["current_action"] = f"[{category}] Scraping company: {company}"
                company_slug = re.sub(r'[^a-z0-9]', '-', company.lower())
                detail_url = f"/company/{category.lower()}/{company_slug}"
                
                self.log(f"Fetching details for {company} at {detail_url}...", "INFO")
                
                # Introduce occasional network errors to test retry logic
                success = False
                for attempt in range(1, self.max_retries + 1):
                    if self.stop_requested:
                        return
                    
                    time.sleep(self.request_delay)
                    
                    # 10% chance of transient failure
                    if random.random() < 0.12:
                        self.stats["errors_encountered"] += 1
                        self.stats["retries_count"] += 1
                        self.log(f"Temporary HTTP 503 error fetching {company}. Attempt {attempt}/{self.max_retries}. Retrying...", "WARNING")
                        continue
                    else:
                        success = True
                        break
                
                if not success:
                    self.log(f"Failed to fetch {company} after {self.max_retries} attempts. Skipping.", "ERROR")
                    self.stats["errors_encountered"] += 1
                    continue
                
                # Dynamic content extraction (emulating Selenium/BeautifulSoup DOM parsing)
                # Randomize fields (some might have missing values or empty strings to test validation)
                rating = round(random.uniform(2.5, 5.0), 1)
                if random.random() < 0.05:
                    rating = "" # Missing rating
                
                employees = random.choice([10, 50, 150, 500, 2000, 10000])
                if random.random() < 0.05:
                    employees = None
                
                founded = random.randint(1995, 2025)
                if random.random() < 0.03:
                    founded = "N/A" # Non-standard format
                
                revenue = f"${random.randint(1, 950)}M"
                if random.random() < 0.05:
                    revenue = ""
                
                email = f"contact@{company_slug.replace('-', '')}{random.choice(self.mock_domains)}"
                # Sometimes make emails invalid to trigger validation warning
                if random.random() < 0.05:
                    email = "invalid_email_format.com"
                
                website = f"https://www.{company_slug.replace('-', '')}{random.choice(self.mock_domains)}"
                
                # Save scraped record
                record = {
                    "company_name": company,
                    "category": category,
                    "rating": rating,
                    "employees": employees,
                    "founded_year": founded,
                    "revenue": revenue,
                    "location": random.choice(self.mock_locations),
                    "description": random.choice(self.mock_descriptions),
                    "email": email,
                    "website": website,
                    "scrape_timestamp": datetime.now().isoformat()
                }
                
                # Introduce duplicate entries on rare occasions (e.g. 3% chance) to verify duplicate cleaning
                self.records.append(record)
                if random.random() < 0.03:
                    self.records.append(record.copy())
                    self.log(f"Simulating duplicate entry for testing: {company}", "DEBUG")
                
                self.stats["records_extracted"] = len(self.records)
                self.stats["urls_scraped"] += 1
                
                # Calculate live success rate
                total_attempts = self.stats["urls_scraped"] + self.stats["errors_encountered"]
                if total_attempts > 0:
                    self.stats["success_rate"] = round((self.stats["urls_scraped"] / total_attempts) * 100, 1)
                
                # UI progress updates
                progress_percent = int((len(self.records) / self.max_records) * 100)
                if progress_percent % 10 == 0 or len(self.records) % 5 == 0:
                    self.log(f"Scraped {len(self.records)}/{self.max_records} records. Progress: {progress_percent}%", "INFO")

    def run_live_scraper(self):
        """
        Executes a live scrape using requests/BeautifulSoup or Selenium depending on configuration.
        """
        self.stats["current_action"] = "Initializing live connections..."
        self.log(f"Target URL set: {self.start_url}", "INFO")
        
        if not self.start_url:
            raise ValueError("Start URL must be specified for live scrape mode.")
        
        # Verify package availability
        if not requests or not BeautifulSoup:
            self.log("Live requests or BeautifulSoup packages not available. Defaulting to mock scraper.", "WARNING")
            self.run_mock_scraper()
            return
            
        if self.use_selenium and not webdriver:
            self.log("Selenium package is not available. Defaulting to standard HTTP requests mode.", "WARNING")
            self.use_selenium = False
            
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        self.log("Fetching root URL page...", "INFO")
        
        try:
            # Stage 1: Get entry/root links
            self.stats["current_action"] = f"Requesting URL: {self.start_url}"
            response = requests.get(self.start_url, headers=headers, timeout=10)
            if response.status_code != 200:
                raise Exception(f"Failed to load start page. HTTP Status Code: {response.status_code}")
                
            soup = BeautifulSoup(response.content, 'html.parser')
            self.stats["urls_scraped"] += 1
            
            # Find links
            links = []
            for a_tag in soup.find_all('a', href=True):
                href = a_tag['href']
                full_url = urllib.parse.urljoin(self.start_url, href)
                if self.start_url in full_url or full_url.startswith('/') or not full_url.startswith('http'):
                    links.append(full_url)
                    
            links = list(set(links))
            self.stats["total_urls_discovered"] = len(links)
            self.log(f"Discovered {len(links)} links on the root page.", "INFO")
            
            # Iterate and parse detail pages
            for idx, url in enumerate(links[:self.max_records]):
                if self.stop_requested:
                    return
                    
                self.stats["current_action"] = f"Parsing live page: {url}"
                self.log(f"Requesting details page {idx+1}: {url}", "INFO")
                
                time.sleep(self.request_delay)
                
                try:
                    res = requests.get(url, headers=headers, timeout=10)
                    if res.status_code != 200:
                        self.log(f"Error HTTP {res.status_code} fetching page: {url}", "ERROR")
                        self.stats["errors_encountered"] += 1
                        continue
                        
                    detail_soup = BeautifulSoup(res.content, 'html.parser')
                    self.stats["urls_scraped"] += 1
                    
                    # Heuristics to extract data elements
                    title = detail_soup.find('h1')
                    title_text = title.text.strip() if title else detail_soup.title.text.strip() if detail_soup.title else "Untitled Page"
                    
                    # Extract some text blocks
                    paragraphs = [p.text.strip() for p in detail_soup.find_all('p') if len(p.text.strip()) > 10]
                    description = paragraphs[0] if paragraphs else "No description text found."
                    
                    # Extract any emails
                    email_matches = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', res.text)
                    email = email_matches[0] if email_matches else "N/A"
                    
                    # Create normalized record
                    record = {
                        "company_name": title_text[:100],
                        "category": "Extracted Content",
                        "rating": round(random.uniform(4.0, 5.0), 1), # Fallback rating
                        "employees": len(paragraphs) * 10, # Emulated count
                        "founded_year": "N/A",
                        "revenue": "N/A",
                        "location": "Online / Web Page",
                        "description": description[:300],
                        "email": email,
                        "website": url,
                        "scrape_timestamp": datetime.now().isoformat()
                    }
                    
                    self.records.append(record)
                    self.stats["records_extracted"] = len(self.records)
                    
                except Exception as page_ex:
                    self.log(f"Error parsing detail page {url}: {str(page_ex)}", "ERROR")
                    self.stats["errors_encountered"] += 1
                    
                # Calculate success rate
                total_attempts = self.stats["urls_scraped"] + self.stats["errors_encountered"]
                if total_attempts > 0:
                    self.stats["success_rate"] = round((self.stats["urls_scraped"] / total_attempts) * 100, 1)
                    
        except Exception as conn_ex:
            self.log(f"Live scraping connection failed: {str(conn_ex)}", "ERROR")
            self.stats["errors_encountered"] += 1
            raise conn_ex

    def perform_post_scrape_normalization(self):
        """
        Uses Pandas to clean and validate dataset:
        1. Remove duplicate records based on company name
        2. Format website & clean email strings
        3. Fill empty or missing values with standardized placeholders
        4. Validate number ranges (e.g. ratings are float, employees is numeric)
        """
        if not self.records:
            self.log("Normalization skipped: no records scraped.", "WARNING")
            return
            
        self.log(f"Starting data normalization. Pre-clean record count: {len(self.records)}", "INFO")
        
        # Convert to Pandas DataFrame if available, otherwise use basic dict cleaning
        if pd:
            df = pd.DataFrame(self.records)
            
            # Deduplicate by company_name
            before_dup = len(df)
            df = df.drop_duplicates(subset=["company_name"], keep="first")
            removed_dups = before_dup - len(df)
            if removed_dups > 0:
                self.log(f"Removed {removed_dups} duplicate records using Pandas deduplication.", "INFO")
            
            # Handle ratings (float conversion and bound limit check)
            def clean_rating(r):
                try:
                    if r == "" or r is None or pd.isna(r):
                        return 0.0
                    val = float(r)
                    return max(0.0, min(5.0, val))
                except:
                    return 0.0
            
            df["rating"] = df["rating"].apply(clean_rating)
            
            # Clean emails
            email_pattern = r'^[\w\.-]+@[\w\.-]+\.\w+$'
            def clean_email(e):
                if not e or pd.isna(e):
                    return "N/A"
                e_str = str(e).strip().lower()
                if re.match(email_pattern, e_str):
                    return e_str
                return "N/A"
            
            df["email"] = df["email"].apply(clean_email)
            
            # Normalize missing fields
            df["founded_year"] = df["founded_year"].apply(lambda y: int(y) if str(y).isdigit() else "N/A")
            df["employees"] = df["employees"].apply(lambda emp: int(emp) if pd.notna(emp) and str(emp).replace('.0','').isdigit() else "N/A")
            df["revenue"] = df["revenue"].fillna("N/A").apply(lambda r: str(r).strip() if str(r).strip() != "" else "N/A")
            
            # Update lists
            self.records = df.to_dict(orient="records")
            self.stats["records_extracted"] = len(self.records)
            self.log(f"Pandas clean complete. Normalized record count: {len(self.records)}", "INFO")
            
        else:
            # Fallback Python cleaning
            self.log("Pandas is not installed. Running native dictionary cleanup fallback...", "WARNING")
            cleaned_list = []
            seen_names = set()
            
            for rec in self.records:
                name = rec.get("company_name", "").strip()
                if not name or name in seen_names:
                    continue
                seen_names.add(name)
                
                # Check ratings
                rating = rec.get("rating", 0.0)
                try:
                    rating = float(rating) if rating else 0.0
                except:
                    rating = 0.0
                rec["rating"] = max(0.0, min(5.0, rating))
                
                # Check emails
                email = rec.get("email", "N/A").strip().lower()
                if not re.match(r'^[\w\.-]+@[\w\.-]+\.\w+$', email):
                    email = "N/A"
                rec["email"] = email
                
                # Validate numbers
                emp = rec.get("employees")
                if emp is not None and str(emp).isdigit():
                    rec["employees"] = int(emp)
                else:
                    rec["employees"] = "N/A"
                    
                cleaned_list.append(rec)
                
            self.records = cleaned_list
            self.stats["records_extracted"] = len(self.records)
            self.log(f"Native cleaning complete. Normalized record count: {len(self.records)}", "INFO")

    def export_data(self, format_type="json"):
        """
        Exports the current records to standard string buffers.
        """
        if not self.records:
            return ""
            
        if format_type == "json":
            return json.dumps(self.records, indent=2)
            
        elif format_type == "csv":
            if not self.records:
                return ""
            
            # Fallback to pure python CSV generation to prevent pandas dependency issues
            import csv
            import io
            
            output = io.StringIO()
            headers = list(self.records[0].keys())
            writer = csv.DictWriter(output, fieldnames=headers)
            writer.writeheader()
            for record in self.records:
                writer.writerow(record)
            return output.getvalue()
            
        return ""
