
import requests
import time

BASE = "https://api.jolpi.ca/ergast/f1"

_cache = {}

session = requests.Session()
session.headers.update({
    "User-Agent": "F1-Stats-Lab/1.0"
})


def safe_request(url, retries=3):
    for attempt in range(retries + 1):
        try:
            response = session.get(url, timeout=30)

            if response.status_code == 429:
                if attempt < retries:
                    wait_time = 3 * (2 ** attempt)
                    print(f"Rate limited. Waiting {wait_time} seconds...")
                    time.sleep(wait_time)
                    continue

            response.raise_for_status()
            return response.json()

        except requests.RequestException as error:
            print("API request error:", error)

            if attempt < retries:
                time.sleep(2 * (attempt + 1))

    return None


def get_laps_led(year):
    year = int(year)

    if year in _cache:
        return _cache[year]

    totals = {}

    schedule_data = safe_request(
        f"{BASE}/{year}.json?limit=1000"
    )

    if not schedule_data:
        return []

    races = (
        schedule_data.get("MRData", {})
        .get("RaceTable", {})
        .get("Races", [])
    )

    for race in races:
        round_number = race.get("round")

        if not round_number:
            continue

        race_data = safe_request(
            f"{BASE}/{year}/{round_number}/laps.json?limit=2000"
        )

        if not race_data:
            print(f"Could not load laps for round {round_number}")
            continue

        race_list = (
            race_data.get("MRData", {})
            .get("RaceTable", {})
            .get("Races", [])
        )

        if not race_list:
            continue

        laps = race_list[0].get("Laps", [])

        for lap in laps:
            for timing in lap.get("Timings", []):
                if timing.get("position") == "1":
                    driver_id = timing.get("driverId")

                    if driver_id:
                        totals[driver_id] = (
                            totals.get(driver_id, 0) + 1
                        )

        # Avoid sending requests too quickly
        time.sleep(1.5)

    result = sorted(
        totals.items(),
        key=lambda item: (-item[1], item[0])
    )

    if result:
        _cache[year] = result

    return result
