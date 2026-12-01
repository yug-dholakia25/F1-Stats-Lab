# F1 Stats Lab

A beginner-oriented Python/Flask Formula 1 statistics web application. It loads historical season data from the Jolpica Ergast-compatible API when available.

## Features in this build
- Season selector (1950 through current year)
- Driver standings and constructor standings
- Race podiums and race schedule
- DNF summary for drivers and teams (based on the data provider's status field)
- Responsive dark interface
- Flask JSON API routes and health endpoint

## Not yet implemented / limitations
- Laps-led calculations: requires lap/session-level data; intended next step is integrating FastF1 and building a local data cache.
- The data provider may not have all seasons/fields; API outages, rate limits or data changes can affect display.
- This is a development version, not yet deployed or production hardened. It does not promise 24/7 uptime.
- DNF status definitions and classified finishes can be nuanced; this first implementation is a simple status-based approximation.

## Windows setup
1. Install Python 3.11+ and VS Code.
2. Extract this folder and open it in VS Code.
3. In terminal, from the project folder:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python run.py
```

4. Open http://127.0.0.1:5000

If PowerShell blocks environment activation, you can use Command Prompt instead: `.venv\Scripts\activate.bat`, or run `.venv\Scripts\python.exe -m pip install -r requirements.txt` and `.venv\Scripts\python.exe run.py` without activation.

## API routes
- `/health`
- `/api/<year>/drivers`
- `/api/<year>/teams`
- `/api/<year>/results`
- `/api/<year>/podiums`
- `/api/<year>/dnfs`
- `/api/<year>/schedule`
- `/api/<year>/laps-led` (placeholder explaining source limitation)

Data source: Jolpica (Ergast-compatible API). The application uses a simple in-process cache for repeated API requests during a run.
