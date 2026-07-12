let timelineChart = null;

$(function () {

    $("#btnSearch").click(searchArtist);

});


async function searchArtist() {

    $("#resultTable tbody").empty();

    const artist = $("#artistName").val().trim();

    if (!artist)
        return;

    // Update Status Text In UI
    $("#status").text("Searching artist...");

    //-----------------------------------
    // Search Artist
    // This is required at first to receive the Artist ID
    //-----------------------------------

    const artistData = await $.ajax({
        url: "https://musicbrainz.org/ws/2/artist",

        method: "GET",

        headers: {
            "User-Agent": "MusicComparer/1.0"
        },

        dataType: "json",

        data: {
            query: artist,
            fmt: "json",
            limit: 1
        }

    });

    if (artistData.artists.length === 0) {

        $("#status").text("Artist not found.");

        return;

    }

    const mbid = artistData.artists[0].id;

    // Update Status Text In UI
    $("#status").text("Loading recordings...");

    //-----------------------------------
    // Load ALL recordings
    // After receiving the Artist ID we can search for the corresponding recordings
    //-----------------------------------

    let offset = 0;

    const limit = 100;

    // this will contain all the found records
    let all = [];

    // Hopefully instances count in databse is not unlimited
    while (true) {

        const data = await $.ajax({

            url: "https://musicbrainz.org/ws/2/recording",

            method: "GET",

            headers: {
                "User-Agent": "MusicComparer/1.0"
            },

            dataType: "json",
            // URL Params
            data: {
                query: "arid:" + mbid,
                fmt: "json",
                limit: limit,
                offset: offset
            }

        });

        all.push(...data.recordings);

        $("#status").text(

            "Loaded " +
            all.length +
            " of " +
            data.count +
            " recordings..."

        );

        offset += limit;

        // Stop after receiving max results from Database
        if (offset >= data.count)
            break;

    }

    //-----------------------------------
    // Count Years
    //-----------------------------------

    const years = {};

    all.forEach(r => {

        if (!r["first-release-date"])
            return;

        const year = r["first-release-date"].substring(0, 4);

        years[year] = (years[year] || 0) + 1;

    });

    //-----------------------------------
    // Sort And Prepare Chart
    //-----------------------------------
    const labels = [];
    const values = [];
    Object.keys(years)
        .sort()
        .forEach(year => {

            labels.push(year);
            values.push(years[year]);

            $("#resultTable tbody").append(
                "<tr>" +
                "<td>" + year + "</td>" +
                "<td>" + years[year] + "</td>" +
                "</tr>"
            );

        });
    // Draw Chart
    drawChart(labels, values);

    // Update Status Text In UI
    // Show total count of found records
    $("#status").text(

        "Finished. " +
        all.length +
        " recordings analysed."

    );

    function drawChart(labels, values) {

        // Clear existing Chart
        if (timelineChart) {
            timelineChart.destroy();
        }

        // Get Context of the chart
        const ctx = document
            .getElementById("timelineChart")
            .getContext("2d");

        // Create a new Chart
        timelineChart = new Chart(ctx, {
            // Diagram Type
            type: "bar",

            //Chart.js Syntax Stuff
            data: {

                labels: labels,

                datasets: [{
                    label: "Songs",

                    data: values,

                    borderWidth: 1
                }]

            },

            options: {

                responsive: true,

                plugins: {
                    title: {
                        display: true,
                        text: "Songs released per year"
                    }
                },

                scales: {

                    y: {
                        beginAtZero: true
                    }

                }

            }

        });

    }

}