import schedule
import time
import requests
from datetime import datetime

# Configure this to match your backend URL
API_URL = 'http://localhost:8000'

def check_reminders():
    """Periodically check for tabs that need reminders"""
    try:
        response = requests.get(f'{API_URL}/api/reminders/due')
        if response.status_code == 200:
            tabs = response.json()
            if tabs:
                print(f"[{datetime.now().isoformat()}] Found {len(tabs)} tabs needing reminders")
                for tab in tabs:
                    print(f"  - {tab['domain']}: {tab['reason']}")
            else:
                print(f"[{datetime.now().isoformat()}] No reminders due")
        else:
            print(f"Error checking reminders: {response.status_code}")
    except Exception as e:
        print(f"Error checking reminders: {e}")

def start_scheduler():
    """Start the scheduler service"""
    print("Starting TabNote Reminder Scheduler...")
    print("Checking for reminders every 30 minutes")
    
    # Schedule reminder check every 30 minutes
    schedule.every(30).minutes.do(check_reminders)
    
    # Also run immediately on start
    check_reminders()
    
    # Keep scheduler running
    while True:
        schedule.run_pending()
        time.sleep(60)  # Check schedule every minute

if __name__ == "__main__":
    try:
        start_scheduler()
    except KeyboardInterrupt:
        print("\nScheduler stopped")
