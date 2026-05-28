import os
import threading
from flask import Flask, jsonify, request, Response, send_from_directory
from scraper import ScrapingEngine

app = Flask(__name__, static_folder='static')

# Global Scraper Instance and Background Thread controller
scraper_instance = None
scraper_thread = None
scraper_lock = threading.Lock()

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/static/<path:path>')
def send_static(path):
    return send_from_directory(app.static_folder, path)

@app.route('/api/status', methods=['GET'])
def get_status():
    global scraper_instance
    with scraper_lock:
        if scraper_instance is None:
            return jsonify({
                "status": "idle",
                "stats": {
                    "total_urls_discovered": 0,
                    "urls_scraped": 0,
                    "records_extracted": 0,
                    "success_rate": 100.0,
                    "errors_encountered": 0,
                    "retries_count": 0,
                    "elapsed_time": 0.0,
                    "current_action": "Ready to start"
                },
                "logs": ["Scraper system online. Waiting for instruction."],
                "records_count": 0
            })
            
        scraper_instance.update_elapsed_time()
        
        # Limit records returned in status to save bandwidth, UI will request full data via /api/data
        return jsonify({
            "status": scraper_instance.status,
            "stats": scraper_instance.stats,
            "logs": scraper_instance.logs[-100:],  # return last 100 logs
            "records_count": len(scraper_instance.records)
        })

@app.route('/api/start', methods=['POST'])
def start_scraping():
    global scraper_instance, scraper_thread
    
    with scraper_lock:
        if scraper_instance and scraper_instance.status == "scraping":
            return jsonify({"error": "Scraper is already running"}), 400
            
        config = request.json or {}
        scraper_instance = ScrapingEngine(config)
        
        # Run scraper in a background thread to prevent blocking
        scraper_thread = threading.Thread(target=scraper_instance.run)
        scraper_thread.daemon = True
        scraper_thread.start()
        
        return jsonify({"message": "Scraper started successfully", "status": scraper_instance.status})

@app.route('/api/stop', methods=['POST'])
def stop_scraping():
    global scraper_instance
    with scraper_lock:
        if not scraper_instance or scraper_instance.status != "scraping":
            return jsonify({"error": "No scraper task is currently active"}), 400
            
        scraper_instance.cancel()
        return jsonify({"message": "Stop signal sent to scraper thread"})

@app.route('/api/data', methods=['GET'])
def get_data():
    global scraper_instance
    with scraper_lock:
        if not scraper_instance:
            return jsonify([])
            
        format_type = request.args.get('format', 'json').lower()
        
        if format_type == 'csv':
            csv_content = scraper_instance.export_data('csv')
            return Response(
                csv_content,
                mimetype="text/csv",
                headers={"Content-disposition": "attachment; filename=scraped_dataset.csv"}
            )
        else:
            return jsonify(scraper_instance.records)

if __name__ == '__main__':
    # Ensure static directory exists
    os.makedirs(app.static_folder, exist_ok=True)
    
    print("--------------------------------------------------")
    print(" Starting Web Data Scraper & Aggregator Server")
    print(" Running at http://127.0.0.1:5000/")
    print("--------------------------------------------------")
    app.run(host='127.0.0.1', port=5000, debug=True)
