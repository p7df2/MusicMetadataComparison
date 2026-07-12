function search() {
    const startYear = Number($("#startYear").val());
    const endYear = Number($("#endYear").val());
    const limitPerYear = $("#limitPerYear").val();


    const diff = startYear - endYear;
    if (limitPerYear) {
        if (limitPerYear === "everything" && diff > 0) {
            alert("If you REALLY want to try this you should at least not select more than 1 year! \n(Otherwise smth. might explode..)");
            return;
        }
    } else {
        alert("Limit needs to be set!");
        return;
    }

    searchAvgSongLengthPerYear(startYear, endYear, limitPerYear);
}

async function searchAvgSongLengthPerYear(startYear, endYear, limitPerYear) {
    // list with avg length per year
    const yearStats = [];
    // this will contain all the found records
    let processingYear = endYear;
    while (processingYear < startYear + 1) {
        // ++ for each processed year
        let result = await ajaxismaximus(processingYear, limitPerYear);
        // Add year and avg length to our list
        yearStats.push(result);
        processingYear++;
    }
    console.log("Years and AVG length:", yearStats);
    createTable(yearStats);
    drawChart(yearStats);
}

async function ajaxismaximus(searchYear, limitPerYear) {
    let all = [];
    // so we are not getting the same results every time (start point..)
    let offset = 0;
    // max we can get from MB
    const limit = 100;
    //
    while (true) {
        try {
            const data = await $.ajax({
                // recording endpoint (yeah we only need the song length.. sorry MusicBrainz :/)
                url: "https://musicbrainz.org/ws/2/recording",

                method: "GET",

                headers: {
                    "User-Agent": "MusicComparer/1.0"
                },

                dataType: "json",
                // URL Params
                data: {
                    query: "firstreleasedate:" + searchYear,
                    fmt: "json",
                    limit: limit,
                    offset: offset
                }

            });

            all.push(...data.recordings);

            // lets get the next 100 entries!!
            offset += limit;

            // Stop after receiving max results from Database
            // Thankfully MB provides a total count... better for them
            // data.count give us all songs for each year.. but thats A LOT
            if (limitPerYear === "everything") {
                console.log("dangerous stuff is happening");
                // ofc we want to see smth in UI here aswell
                logRequestStatus(data.count, all.length, data.count, searchYear);
                if (offset >= data.count)
                    break;
            } else {
                logRequestStatus(data.count, all.length, limitPerYear, searchYear);
                if (offset >= limitPerYear)
                    break;
            }
        } catch {
            $("#status").text("Error receiving data for year " + searchYear);
            return [searchYear, "ERROR"];
        }
        // lets wait for a bit before firering our next request :)
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    // Ok, now we should have all the recordings for the GIVEN year.. uff
    let yearAndAvgLength = createYearStats(all, searchYear);
    return yearAndAvgLength;
}

function logRequestStatus(totalDataCount, alreadyLoaded, limitPerYear, searchYear) {
    // still 100 per request
    let requiredRequests = Math.round(((totalDataCount - alreadyLoaded) / 100));
    $("#status").text(
        "Loaded " +
        alreadyLoaded +
        " of "
        + limitPerYear + " songs for the year "
        + searchYear
        + " (actually there are "
        + totalDataCount
        + " songs in the database but receiving them would require "
        + requiredRequests
        + " additional requests.. (asuming 100 songs per request))"
    );
}

function createYearStats(records, year) {
    // all track lengths
    const lengths = [];
    records.forEach(r => {
        // as i said, we only need the length..
        if (!r["length"])
            return;
        const songLength = r["length"];
        // take ur place in the list
        lengths.push(songLength);
    });
    // now as we got all the lengths in to the list lets get the avg length
    const avg = getAvgFromList(lengths);
    console.log("All lenghts for year " + year, lengths);
    console.log("Average Length For Year " + year + " :" + avg);
    return [year, avg];
}

function getAvgFromList(numbers) {
    let sum = 0;
    for (let number of numbers) {
        sum += number
    }
    const average = sum / numbers.length;
    return convertSToM(convertMsToS(average));
}

function convertMsToS(milliseconds) {
    console.log(milliseconds);
    return Math.round(milliseconds / 1000);
}

function convertSToM(seconds) {
    return (seconds / 60).toFixed(1);
}

function createTable(yearStats) {
    $("#resultTable tbody").empty();
    yearStats.forEach(row => {
        const year = row[0];
        const avgLength = row[1];
        $("#resultTable tbody").append(
            `
        <tr>
            <td>${year}</td>
            <td>${avgLength}</td>
        </tr>
        `
        );

    });
}

let lengthChart = null;
function drawChart(yearStats) {
    const labels = yearStats.map(item => item[0]);
    const values = yearStats.map(item => item[1]);

    // clear chart
    if (lengthChart) {
        lengthChart.destroy();
    }

    const ctx = document
        .getElementById("lengthChart")
        .getContext("2d");

    lengthChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Average Song Length (minutes)",
                data: values,
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: "Song Length Development"
                }
            },
            scales: {
                y: {
                    min: 2,
                    title: {
                        display: true,
                        text: "Minutes"
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: "Year"
                    }
                }
            }
        }
    });
}

$(document).ready(function () {
    prepareInputFields();
    addEventListeners();
});

function prepareInputFields() {
    const currentYear = new Date().getFullYear();
    for (let y = currentYear; y >= 1900; y--) {
        $("#startYear").append(
            $("<option>").val(y).text(y)
        );
    }
    for (let y = currentYear; y >= 1900; y--) {
        $("#endYear").append(
            $("<option>").val(y).text(y)
        );
    }

}

function addEventListeners() {
    // Listener to make sure start is before end
    $("#startYear").on("change", function () {
        const startValue = $(this).val();
        const endValue = $("#endYear").val();
        if (endValue) {
            if (endValue > startValue) {
                $("#endYear").val(startValue);
            }
        }
    });
    $("#endYear").on("change", function () {
        const startValue = $("#startYear").val();
        const endValue = $(this).val();
        if (endValue) {
            if (endValue > startValue) {
                $("#startYear").val(endValue);
            }
        }
    });
    // Search Click
    $("#searchBtn").on("click", search);
}