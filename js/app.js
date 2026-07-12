function setLoading() {

    $("#musicbrainzTable thead").html("");
    $("#itunesTable thead").html("");

    $("#musicbrainzTable tbody").html(
        '<tr><td class="loading">Loading...</td></tr>'
    );

    $("#itunesTable tbody").html(
        '<tr><td class="loading">Loading...</td></tr>'
    );
}

function search() {

    var term = $("#searchText").val().trim();
    var type = $("#searchType").val();
    const year = $("#searchYear").val();
    const limit = $("#limit").val();
    console.log(limit);
    console.log(type);

    switch (type) {
        case "trackAndYear":
            if (!term) {
                alert("Please enter a search term");
                return;
            }
            term += " AND firstreleasedate:" + year;
            type = "recordings";
            break;
        case "yearOnly":
            term = "firstreleasedate:" + year;
            type = "recordings";
            break;
        default:
            break;
    }

    if (!term) {
        alert("Please enter a search term");
        return;
    }

    setLoading();
    searchMusicBrainz(term, type, limit);
    if (type === "track" || type === "artist") {
        searchITunes(term, type, limit);
    }
    else {
        $("#itunesTable tbody").html(
            '<tr><td class="loading">Does Not Provide Any Data For The Requested Type</td></tr>'
        );
        $("#itunes-title").html(`
              iTunes Search API
        `);
    }
}

function searchMusicBrainz(term, type, limit) {

    let url;

    if (type === "artist") {
        // Define URL and add params directly
        url =
            "https://musicbrainz.org/ws/2/artist?query=" +
            encodeURIComponent(term) +
            "&fmt=json&limit=" + limit;

        $("#musicbrainzTable thead").html(`
            <tr>
                <th>Row</th>
                <th>Name</th>
                <th>Country</th>
                <th>Begin-Area</th>
                <th>Type</th>
                <th>Score</th>
            </tr>
        `);
    }
    else {

        url =
            "https://musicbrainz.org/ws/2/recording?query=" +
            encodeURIComponent(term) +
            "&fmt=json&limit=" + limit;

        $("#musicbrainzTable thead").html(`
            <tr>
                <th>Row</th>
                <th>Track</th>
                <th>Artist</th>
                <th>Length</th>
                <th>Release Date</th>
                <th>Score</th>
            </tr>
        `);
    }

    $.ajax({
        url: url,
        method: "GET",
        headers: {
            "User-Agent": "MusicComparer/1.0"
        },
        dataType: "json",
        success: function (data) {
            let html = "";

            if (type === "artist") {

                (data.artists || []).forEach((a, index) => {
                    html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${a.name || ""}</td>
                        <td>${a.country || ""}</td>
                        <td>${a["begin-area"]?.name || ""}</td>
                        <td>${a.type || ""}</td>
                        <td>${a.score || ""}</td>
                    </tr>`;
                });

                // Response Count
                $("#musicBrainz-title").html(`
              MusicBrainz (${data.artists.length})
        `);
            }
            else {

                (data.recordings || []).forEach((r, index) => {

                    html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${r.title || ""}</td>
                        <td>${r["artist-credit"][0]?.name || ""}</td>
                        <td>${r.length ? Math.round(r.length / 1000) + " sec" : ""}</td>
                        <td>${r["first-release-date"] || ""}</td>
                        <td>${r.score || ""}</td>
                    </tr>`;
                });

                // Response Count
                $("#musicBrainz-title").html(`
              MusicBrainz (${data.recordings.length})
        `);

            }

            $("#musicbrainzTable tbody").html(
                html || '<tr><td colspan="4">No results found</td></tr>'
            );

            $("#musicBrainzDatabaseRows").html(`
              Total Database Rows (${data.count})
        `);
        }
    });
}

function searchITunes(term, type, limit) {

    const entity =
        type === "artist"
            ? "musicArtist"
            : "song";

    if (type === "artist") {

        $("#itunesTable thead").html(`
            <tr>
                <th>Row</th>
                <th>Artist</th>
                <th>Primäres Genre</th>
                <th>Type</th>
                <th>Link</th>
            </tr>
        `);
    }
    else {

        $("#itunesTable thead").html(`
            <tr>
                <th>Row</th>
                <th>Track</th>
                <th>Artist</th>
                <th>Length</th>
                <th>Release Date</th>
                <th>Album</th>
                <th>Genre</th>            
                <th>Preview</th>
            </tr>
        `);
    }

    $.ajax({
        url:
            "https://itunes.apple.com/search" +
            "?term=" + encodeURIComponent(term) +
            "&limit=" + limit +
            "&entity=" + entity,
        method: "GET",
        dataType: "jsonp",

        success: function (data) {
            let html = "";

            if (type === "artist") {

                (data.results || []).forEach((a, index) => {

                    html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${a.artistName || ""}</td>
                        <td>${a.primaryGenreName || ""}</td>
                        <td>${a.artistType || ""}</td>                    
                        <td>
                            ${a.artistLinkUrl
                            ? `<a href="${a.artistLinkUrl}" target="_blank">Open</a>`
                            : ""}
                        </td>
                    </tr>`;
                });
            }
            else {

                (data.results || []).forEach((t, index) => {

                    let releaseDate = t.releaseDate;
                    if (releaseDate) {
                        releaseDate = new Date(releaseDate);
                        releaseDate =
                            releaseDate.getFullYear() + "-" +
                            String(releaseDate.getMonth() + 1).padStart(2, "0") + "-" +
                            String(releaseDate.getDate()).padStart(2, "0");
                    }

                    html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${t.trackName || ""}</td>
                        <td>${t.artistName || ""}</td>
                        <td>${t.trackTimeMillis ? Math.round(t.trackTimeMillis / 1000) + " sec" : ""}</td>    
                        <td>${releaseDate || ""}</td>
                        <td>${t.collectionName || ""}</td>
                        <td>${t.primaryGenreName || ""}</td>                                              
                        <td>
                            ${t.previewUrl
                            ? `<audio controls src="${t.previewUrl}"></audio>`
                            : ""}
                        </td>
                    </tr>`;
                });

            }

            $("#itunesTable tbody").html(
                html || '<tr><td colspan="4">No results found</td></tr>'
            );

            // Response Count
            $("#itunes-title").html(`
              iTunes Search API (${data.resultCount})
        `);
        }
    });
}

$("#searchBtn").on("click", search);

$("#searchText").on("keypress", function (e) {

    if (e.which === 13) {
        search();
    }
});

$(document).ready(function () {
    prepareInputFields();
});

function prepareInputFields() {
    // Disable Year By Default As Artist Search is first
    disableYearInput(true);
    // prepare selectOneMenu
    const currentYear = new Date().getFullYear();
    for (let y = currentYear; y >= 1900; y--) {
        $("#searchYear").append(
            $("<option>").val(y).text(y)
        );
    }
    // Limit Input Listener
    $("#limit").on("input", function () {
        this.value = this.value.replace(/[^0-9]/g, "");

        if (this.value > 100) {
            alert("Limit Is Capped At 100 :/")
            this.value = 100;
        }
    });
    // Search Type Change Listener
    $("#searchType").on("change", function () {
        console.log("Type Changed");
        const value = $(this).val();
        switch (value) {
            case "yearOnly":
                disableTermInput(true)
                disableYearInput(false);
                break;
            case "artist":
                disableYearInput(true);
                disableTermInput(false);
                break;
            case "track":
                disableYearInput(true);
                disableTermInput(false);
                break;
            default:
                disableTermInput(false);
                disableYearInput(false);
                break;
        }
    });
}

function disableTermInput(disabled) {
    $("#searchText").prop("disabled", disabled);
}

function disableYearInput(disabled) {
    $("#searchYear").prop("disabled", disabled);
}
