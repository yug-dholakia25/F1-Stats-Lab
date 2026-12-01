def dashboard_data():
    return {
        "season": 2026,
        "note": "F1 Stats Lab",
        "summary": [
            {"label": "Drivers", "value": "22", "icon": "users"},
            {"label": "Teams", "value": "11", "icon": "shield"},
            {"label": "Race weekends", "value": "24", "icon": "calendar"},
            {"label": "Data coverage", "value": "Live", "icon": "database"},
        ],
        "drivers": [],
        "features": [
            "Podium archive",
            "Laps led",
            "Driver DNFs",
            "Team DNFs",
            "Championships",
            "Race explorer",
        ],
    }