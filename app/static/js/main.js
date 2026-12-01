
"use strict";

const $ = id => document.getElementById(id);

const yearSelect = $("year");
const currentYear = new Date().getFullYear();

const state = {
    year: currentYear,
    data: null
};

const esc = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

function driverName(driver) {
    if (!driver) return "Unknown";

    return (
        (driver.givenName || "") + " " +
        (driver.familyName || "")
    ).trim();
}

function showToast(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function fillYears() {
    for (let year = currentYear; year >= 1950; year--) {
        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        yearSelect.appendChild(option);
    }

    yearSelect.value = currentYear;
}

async function fetchSeason(year) {
    showToast("Loading season data...");

    try {
        const response = await fetch(
            `/api/${year}/dashboard`
        );

        if (!response.ok) {
            throw new Error("Season data could not be loaded.");
        }

        const data = await response.json();

        // Fetch laps-led data separately
        let lapsLed = [];

        try {
            const lapsResponse = await fetch(
                `/api/${year}/laps-led`
            );

            if (lapsResponse.ok) {
                lapsLed = await lapsResponse.json();
            } else {
                console.error("Laps-led request failed:", lapsResponse.status);
            }
        } catch (error) {
            console.error("Could not fetch laps-led data:", error);
        }

        data.lapsLed = lapsLed;

        state.year = year;
        state.data = data;

        renderDashboard(data);

        showToast("Season data loaded.");

    } catch (error) {
        console.error(error);
        showToast("Unable to load season data.");
    }
}


/* DRIVER STANDINGS */

function renderDrivers(drivers) {
    const tbody = $("driversTable");

    if (!drivers || !drivers.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5">No driver standings available.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = drivers.map(item => {
        const driver = item.Driver || {};
        const constructor = item.Constructors?.[0] || {};

        return `
            <tr>
                <td>${esc(item.position)}</td>
                <td class="driver-cell">
                    ${esc(driverName(driver))}
                </td>
                <td>${esc(constructor.name || "Unknown")}</td>
                <td class="points-cell">${esc(item.points)}</td>
                <td>${esc(item.wins)}</td>
            </tr>
        `;
    }).join("");
}


/* TEAM STANDINGS */

function renderTeams(teams) {
    const tbody = $("teamsTable");

    if (!teams || !teams.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4">No team standings available.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = teams.map(item => {
        const constructor = item.Constructor || {};

        return `
            <tr>
                <td>${esc(item.position)}</td>
                <td class="driver-cell">
                    ${esc(constructor.name || "Unknown")}
                </td>
                <td class="points-cell">${esc(item.points)}</td>
                <td>${esc(item.wins)}</td>
            </tr>
        `;
    }).join("");
}


/* PODIUM ARCHIVE */

function renderPodiums(podiums) {
    const container = $("podiumList");

    if (!podiums || !podiums.length) {
        container.innerHTML = `
            <div class="panel">No podium data available.</div>
        `;
        return;
    }

    container.innerHTML = podiums.map(race => {
        const results = race.results || [];
        const winner = results[0];

        if (!winner) return "";

        const driver = winner.Driver || {};
        const team = winner.Constructor || {};

        return `
            <div class="podium-card">
                <h3>
                    Round ${esc(race.round)} ·
                    ${esc(race.race)}
                </h3>

                <div class="podium-positions">
                    <div class="podium-position">
                        <div class="place place-1">1</div>
                        <div class="name">${esc(driverName(driver))}</div>
                        <div class="team">${esc(team.name || "Unknown")}</div>
                    </div>

                    <div class="podium-position">
                        <div class="place place-2">2</div>
                        <div class="name">Podium data unavailable</div>
                    </div>

                    <div class="podium-position">
                        <div class="place place-3">3</div>
                        <div class="name">Podium data unavailable</div>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}


/* DNFs */

function renderDNFs(drivers, teams) {
    const driverBody = $("dnfDrivers");
    const teamBody = $("dnfTeams");

    const driverEntries = Object.entries(drivers || {})
        .sort((a, b) => b[1] - a[1]);

    const teamEntries = Object.entries(teams || {})
        .sort((a, b) => b[1] - a[1]);

    driverBody.innerHTML = driverEntries.length
        ? driverEntries.map(([name, count]) => `
            <tr>
                <td>${esc(name)}</td>
                <td class="points-cell">${esc(count)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="2">No DNF data.</td></tr>`;

    teamBody.innerHTML = teamEntries.length
        ? teamEntries.map(([name, count]) => `
            <tr>
                <td>${esc(name)}</td>
                <td class="points-cell">${esc(count)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="2">No DNF data.</td></tr>`;
}


/* CALENDAR */

function renderCalendar(calendar) {
    const container = $("calendarList");

    if (!calendar || !calendar.length) {
        container.innerHTML = "No calendar data available.";
        return;
    }

    container.innerHTML = calendar.map(race => `
        <div class="calendar-card">
            <div class="calendar-round">
                R${esc(race.round)}
            </div>

            <div class="calendar-info">
                <h3>${esc(race.name)}</h3>
                <p>
                    ${esc(race.circuit || "")}
                    ·
                    ${esc(race.country || "")}
                </p>
            </div>

            <div class="calendar-date">
                ${esc(race.date || "TBA")}
            </div>
        </div>
    `).join("");
}


/* LAPS LED */

function renderLapsLed(data) {
    const tbody = $("lapsLedTable");

    if (!data || !data.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3">No laps-led data available.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = data.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td class="driver-cell">${esc(item.name)}</td>
            <td class="points-cell">${esc(item.laps)}</td>
        </tr>
    `).join("");
}


/* DRIVER COMPARISON */

function populateComparison(drivers) {
    const select1 = $("compareDriver1");
    const select2 = $("compareDriver2");

    select1.innerHTML = `<option value="">Select Driver 1</option>`;
    select2.innerHTML = `<option value="">Select Driver 2</option>`;

    drivers.forEach(item => {
        const driver = item.Driver || {};
        const id = driver.driverId;
        const name = driverName(driver);

        const option1 = document.createElement("option");
        option1.value = id;
        option1.textContent = name;

        const option2 = document.createElement("option");
        option2.value = id;
        option2.textContent = name;

        select1.appendChild(option1);
        select2.appendChild(option2);
    });
}

function compareDrivers() {
    const data = state.data?.drivers || [];

    const id1 = $("compareDriver1").value;
    const id2 = $("compareDriver2").value;

    const first = data.find(
        item => item.Driver?.driverId === id1
    );

    const second = data.find(
        item => item.Driver?.driverId === id2
    );

    if (!first || !second) {
        showToast("Select two drivers.");
        return;
    }

    $("compareName1").textContent = driverName(first.Driver);
    $("compareName2").textContent = driverName(second.Driver);

    const stats = [
        ["Position", first.position, second.position],
        ["Points", first.points, second.points],
        ["Wins", first.wins, second.wins],
        ["Nationality", first.Driver.nationality, second.Driver.nationality],
        ["Team", first.Constructors?.[0]?.name || "Unknown", second.Constructors?.[0]?.name || "Unknown"]
    ];

    $("compareTable").innerHTML = stats.map(row => `
        <tr>
            <td>${esc(row[0])}</td>
            <td>${esc(row[1])}</td>
            <td>${esc(row[2])}</td>
        </tr>
    `).join("");
}


/* SEARCH */

function searchSeason() {
    const query = $("globalSearchInput")
        .value.trim().toLowerCase();

    const container = $("globalSearchResults");

    if (!query) {
        container.innerHTML = "";
        showToast("Enter a search term.");
        return;
    }

    const drivers = state.data?.drivers || [];
    const teams = state.data?.teams || [];

    const driverMatches = drivers.filter(item => {
        const name = driverName(item.Driver).toLowerCase();

        const team = (
            item.Constructors?.[0]?.name || ""
        ).toLowerCase();

        return name.includes(query) || team.includes(query);
    });

    const teamMatches = teams.filter(item => {
        return (
            item.Constructor?.name || ""
        ).toLowerCase().includes(query);
    });

    const driverHTML = driverMatches.map(item => `
        <div class="search-result">
            <strong>${esc(driverName(item.Driver))}</strong>
            <small>
                ${esc(item.Constructors?.[0]?.name || "Unknown team")}
                ·
                ${esc(item.points)} points
                ·
                ${esc(item.wins)} wins
            </small>
        </div>
    `).join("");

    const teamHTML = teamMatches.map(item => `
        <div class="search-result">
            <strong>${esc(item.Constructor?.name)}</strong>
            <small>
                ${esc(item.points)} points
                ·
                ${esc(item.wins)} wins
            </small>
        </div>
    `).join("");

    container.innerHTML = driverHTML + teamHTML;

    if (!driverHTML && !teamHTML) {
        container.innerHTML = `<p>No results found.</p>`;
    }
}


/* DASHBOARD */

function renderDashboard(data) {
    $("statSeason").textContent = data.year;

    $("statDrivers").textContent =
        data.drivers?.length || "--";

    $("statTeams").textContent =
        data.teams?.length || "--";

    $("statRaces").textContent =
        data.calendar?.length || "--";

    renderDrivers(data.drivers);
    renderTeams(data.teams);
    renderPodiums(data.podiums);
    renderDNFs(data.dnfDrivers, data.dnfTeams);
    renderCalendar(data.calendar);
    renderLapsLed(data.lapsLed);

    populateComparison(data.drivers || []);
}


/* NAVIGATION */

function setupNavigation() {
    const links = document.querySelectorAll(".nav-link");

    links.forEach(link => {
        link.addEventListener("click", () => {
            links.forEach(item => item.classList.remove("active"));
            link.classList.add("active");
        });
    });
}


/* EVENTS */

yearSelect.addEventListener("change", () => {
    fetchSeason(Number(yearSelect.value));
});

$("refreshBtn").addEventListener("click", () => {
    fetchSeason(Number(yearSelect.value));
});

$("compareBtn").addEventListener("click", compareDrivers);

$("globalSearchBtn").addEventListener("click", searchSeason);

$("globalSearchInput").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        searchSeason();
    }
});


/* START */

fillYears();
setupNavigation();
fetchSeason(currentYear);
