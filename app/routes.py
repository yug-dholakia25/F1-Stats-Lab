
import requests
from functools import lru_cache
from flask import jsonify, render_template
from .laps_data import get_laps_led

BASE = "https://api.jolpi.ca/ergast/f1"

session = requests.Session()
session.headers.update({
    "User-Agent": "F1-Stats-Lab/1.0"
})


@lru_cache(maxsize=64)
def api_get(url):
    try:
        response = session.get(url, timeout=20)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as error:
        print("API error:", error)
        return None


def extract(data, table, key):
    if not data:
        return []

    return (
        data.get("MRData", {})
        .get(table, {})
        .get(key, [])
    )


@lru_cache(maxsize=16)
def get_season_data(year):
    year = int(year)

    drivers_data = api_get(
        f"{BASE}/{year}/driverStandings.json?limit=100"
    )

    teams_data = api_get(
        f"{BASE}/{year}/constructorStandings.json?limit=100"
    )

    schedule_data = api_get(
        f"{BASE}/{year}.json?limit=100"
    )

    results_data = api_get(
        f"{BASE}/{year}/results.json?limit=1000"
    )

    podium_data = api_get(
        f"{BASE}/{year}/results/1.json?limit=1000"
    )

    driver_lists = extract(
        drivers_data, "StandingsTable", "StandingsLists"
    )

    team_lists = extract(
        teams_data, "StandingsTable", "StandingsLists"
    )

    drivers = (
        driver_lists[0].get("DriverStandings", [])
        if driver_lists else []
    )

    teams = (
        team_lists[0].get("ConstructorStandings", [])
        if team_lists else []
    )

    races = extract(
        schedule_data, "RaceTable", "Races"
    )

    result_races = extract(
        results_data, "RaceTable", "Races"
    )

    podium_races = extract(
        podium_data, "RaceTable", "Races"
    )

    dnfs_drivers = {}
    dnfs_teams = {}

    for race in result_races:
        for result in race.get("Results", []):
            status = result.get("status", "")

            finished = (
                status == "Finished"
                or status.startswith("+")
            )

            if finished:
                continue

            driver = result.get("Driver", {})
            constructor = result.get("Constructor", {})

            driver_name = (
                driver.get("givenName", "")
                + " "
                + driver.get("familyName", "")
            ).strip()

            team_name = constructor.get("name", "Unknown")

            dnfs_drivers[driver_name] = (
                dnfs_drivers.get(driver_name, 0) + 1
            )

            dnfs_teams[team_name] = (
                dnfs_teams.get(team_name, 0) + 1
            )

    calendar = []

    for race in races:
        calendar.append({
            "round": race.get("round"),
            "name": race.get("raceName"),
            "circuit": race.get("Circuit", {}).get("circuitName"),
            "country": race.get("Circuit", {}).get(
                "Location", {}
            ).get("country"),
            "date": race.get("date"),
            "time": race.get("time", "")
        })

    podiums = []

    for race in podium_races:
        podiums.append({
            "race": race.get("raceName"),
            "date": race.get("date"),
            "round": race.get("round"),
            "results": race.get("Results", [])
        })

    return {
        "year": year,
        "drivers": drivers,
        "teams": teams,
        "podiums": podiums,
        "dnfDrivers": dnfs_drivers,
        "dnfTeams": dnfs_teams,
        "calendar": calendar,
        "lapsLed": []
    }


def register_routes(app):

    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/api/<int:year>/dashboard")
    def dashboard(year):
        return jsonify(get_season_data(year))

    @app.route("/api/<int:year>/drivers")
    def drivers_route(year):
        return jsonify(get_season_data(year)["drivers"])

    @app.route("/api/<int:year>/teams")
    def teams_route(year):
        return jsonify(get_season_data(year)["teams"])

    @app.route("/api/<int:year>/schedule")
    def schedule(year):
        return jsonify(get_season_data(year)["calendar"])

    @app.route("/api/<int:year>/results")
    def results(year):
        return jsonify(get_season_data(year)["podiums"])

    @app.route("/api/<int:year>/race-winners")
    def race_winners(year):
        return jsonify(get_season_data(year)["podiums"])

    @app.route("/api/<int:year>/laps-led")
    def laps_led_route(year):

        season = get_season_data(year)

        driver_names = {}

        for item in season["drivers"]:
            driver = item.get("Driver", {})

            driver_id = driver.get("driverId")

            name = (
                driver.get("givenName", "")
                + " "
                + driver.get("familyName", "")
            ).strip()

            if driver_id:
                driver_names[driver_id] = name

        totals = get_laps_led(year)

        data = [
            {
                "driverId": driver_id,
                "name": driver_names.get(driver_id, driver_id),
                "laps": laps
            }
            for driver_id, laps in totals
        ]

        return jsonify(data)
